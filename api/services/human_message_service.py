"""
Human Message Service
用于处理人工客服消息的插入和管理
"""
from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session

from extensions.ext_database import db
from models.enums import ConversationFromSource
from models.model import Conversation, Message


class HumanMessageService:
    @staticmethod
    def insert_human_message(
        conversation_id: str,
        query: str,
        answer: str,
        parent_message_id: str | None = None,
        from_account_id: str | None = None,
    ) -> Message:
        """
        插入人工回复到 Dify 会话

        Args:
            conversation_id: 会话ID
            query: 客户问题（如果是人工主动发送，可以为空）
            answer: 人工回复内容
            parent_message_id: 上一条消息ID
            from_account_id: 客服账号ID

        Returns:
            Message: 创建的消息对象
        """
        with Session(db.engine, expire_on_commit=False) as session:
            # 1. 获取会话信息
            stmt = select(Conversation).where(Conversation.id == conversation_id)
            conversation = session.execute(stmt).scalar_one_or_none()

            if not conversation:
                raise ValueError(f"Conversation {conversation_id} not found")

            # 2. 如果没有指定 parent_message_id，获取最后一条消息
            if not parent_message_id:
                stmt = (
                    select(Message)
                    .where(Message.conversation_id == conversation_id)
                    .order_by(Message.created_at.desc())
                    .limit(1)
                )
                last_message = session.execute(stmt).scalar_one_or_none()

                if last_message:
                    parent_message_id = last_message.id

            # 3. 如果 query 为空，从最后一条客户消息获取
            if not query:
                stmt = (
                    select(Message)
                    .where(
                        Message.conversation_id == conversation_id,
                        Message.from_source == ConversationFromSource.API,  # 只查询来自 API 的客户消息
                    )
                    .order_by(Message.created_at.desc())
                    .limit(1)
                )
                last_customer_message = session.execute(stmt).scalar_one_or_none()

                if last_customer_message:
                    query = last_customer_message.query
                else:
                    query = ""  # 如果没有客户消息，使用空字符串

            # 4. 创建人工消息
            message = Message(
                id=str(uuid4()),
                app_id=conversation.app_id,
                conversation_id=conversation_id,
                parent_message_id=parent_message_id,
                # 输入参数（人工回复没有输入参数，使用空字典）
                inputs={},
                # 用户问题
                query=query,
                message={"role": "user", "content": query},
                message_tokens=len(query),
                message_unit_price=Decimal(0),
                message_price_unit=Decimal("0.001"),
                # 人工回复
                answer=answer,
                answer_tokens=len(answer),
                answer_unit_price=Decimal(0),
                answer_price_unit=Decimal("0.001"),
                # 标记来源
                from_source=ConversationFromSource.CONSOLE,  # 使用枚举值
                from_account_id=from_account_id,
                from_end_user_id=conversation.from_end_user_id,
                # 其他字段
                status="normal",
                currency="USD",
                total_price=Decimal(0),
                provider_response_latency=0,
                agent_based=False,
                invoke_from=None,  # 人工回复不需要 invoke_from
                app_mode=conversation.mode,
                created_at=datetime.now(timezone.utc),
                updated_at=datetime.now(timezone.utc),
            )

            # 5. 保存到数据库
            session.add(message)

            # 6. 更新会话的对话计数和时间
            conversation.dialogue_count = conversation.dialogue_count + 1 if conversation.dialogue_count else 1
            conversation.updated_at = datetime.now(timezone.utc)

            session.commit()

            return message

    @staticmethod
    def get_last_message_id(conversation_id: str) -> str | None:
        """获取会话的最后一条消息ID"""
        with Session(db.engine, expire_on_commit=False) as session:
            stmt = (
                select(Message)
                .where(Message.conversation_id == conversation_id)
                .order_by(Message.created_at.desc())
                .limit(1)
            )
            last_message = session.execute(stmt).scalar_one_or_none()

            return last_message.id if last_message else None
