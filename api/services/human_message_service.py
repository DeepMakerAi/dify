"""
Human Message Service
用于处理人工客服消息的插入和管理
"""
from datetime import datetime
from decimal import Decimal
from uuid import uuid4

from extensions.ext_database import db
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
        # 1. 获取会话信息
        conversation = db.session.query(Conversation).filter(Conversation.id == conversation_id).first()

        if not conversation:
            raise ValueError(f"Conversation {conversation_id} not found")

        # 2. 如果没有指定 parent_message_id，获取最后一条消息
        if not parent_message_id:
            last_message = (
                db.session.query(Message)
                .filter(Message.conversation_id == conversation_id)
                .order_by(Message.created_at.desc())
                .first()
            )

            if last_message:
                parent_message_id = last_message.id

        # 3. 如果 query 为空，从最后一条消息获取
        if not query:
            last_customer_message = (
                db.session.query(Message)
                .filter(
                    Message.conversation_id == conversation_id,
                    Message.from_source.in_(["api", "web_app"]),  # 客户消息
                )
                .order_by(Message.created_at.desc())
                .first()
            )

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
            from_source="console",  # 使用 console 表示来自控制台
            from_account_id=from_account_id,
            from_end_user_id=conversation.from_end_user_id,
            # 其他字段
            status="normal",
            currency="USD",
            total_price=Decimal(0),
            provider_response_latency=0,
            agent_based=False,
            invoke_from="console",
            app_mode=conversation.mode,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow(),
        )

        # 5. 保存到数据库
        db.session.add(message)

        # 6. 更新会话的对话计数和时间
        conversation.dialogue_count = conversation.dialogue_count + 1 if conversation.dialogue_count else 1
        conversation.updated_at = datetime.utcnow()

        db.session.commit()

        return message

    @staticmethod
    def get_last_message_id(conversation_id: str) -> str | None:
        """获取会话的最后一条消息ID"""
        last_message = (
            db.session.query(Message)
            .filter(Message.conversation_id == conversation_id)
            .order_by(Message.created_at.desc())
            .first()
        )

        return last_message.id if last_message else None
