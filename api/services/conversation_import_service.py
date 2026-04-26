from datetime import datetime
from uuid import uuid4

from extensions.ext_database import db
from models.enums import ConversationFromSource, ConversationStatus, MessageStatus
from models.model import App, Conversation, EndUser, Message


class ConversationImportService:
    @staticmethod
    def import_conversations(app_id: str, account_id: str, data: dict) -> dict:
        """导入会话数据"""
        app = db.session.query(App).filter(App.id == app_id).first()
        if not app:
            raise ValueError("App not found")

        results = {
            "success": 0,
            "failed": 0,
            "messages_created": 0,
            "messages_skipped": 0,
            "errors": [],
        }

        conversations = data.get("conversations", [])

        for idx, conv_data in enumerate(conversations):
            try:
                # 验证必需字段
                ConversationImportService._validate_conversation(conv_data)

                # 创建或获取 EndUser
                end_user = ConversationImportService._get_or_create_end_user(
                    app_id=app_id, tenant_id=app.tenant_id, session_id=conv_data["user"]
                )

                # 创建或获取 Conversation
                conversation = ConversationImportService._get_or_create_conversation(
                    app=app, end_user=end_user, conv_data=conv_data
                )

                # 创建 Messages（带去重）
                msg_stats = ConversationImportService._create_messages(
                    app=app,
                    conversation=conversation,
                    end_user=end_user,
                    account_id=account_id,
                    messages_data=conv_data["messages"],
                )

                results["success"] += 1
                results["messages_created"] += msg_stats["created"]
                results["messages_skipped"] += msg_stats["skipped"]

            except Exception as e:
                results["failed"] += 1
                results["errors"].append(
                    {"index": idx, "conversation_id": conv_data.get("conversation_id"), "error": str(e)}
                )

        db.session.commit()
        return results

    @staticmethod
    def _validate_conversation(conv_data: dict):
        """验证会话数据"""
        if not conv_data.get("user"):
            raise ValueError("Missing required field: user")
        if not conv_data.get("name"):
            raise ValueError("Missing required field: name")
        if not conv_data.get("messages"):
            raise ValueError("Missing required field: messages")

        # 验证每条消息必须有 message_id
        for idx, msg in enumerate(conv_data["messages"]):
            if not msg.get("message_id"):
                raise ValueError(f"Message at index {idx} missing required field: message_id")

    @staticmethod
    def _get_or_create_end_user(app_id: str, tenant_id: str, session_id: str) -> EndUser:
        """获取或创建终端用户"""
        end_user = (
            db.session.query(EndUser)
            .filter(EndUser.app_id == app_id, EndUser.session_id == session_id, EndUser.type == "browser")
            .first()
        )

        if not end_user:
            end_user = EndUser(
                id=str(uuid4()),
                tenant_id=tenant_id,
                app_id=app_id,
                type="browser",
                session_id=session_id,
                is_anonymous=True,
            )
            db.session.add(end_user)
            db.session.flush()

        return end_user

    @staticmethod
    def _get_or_create_conversation(app: App, end_user: EndUser, conv_data: dict) -> Conversation:
        """获取或创建会话"""
        conversation_id = conv_data.get("conversation_id") or str(uuid4())

        # 检查会话是否已存在
        conversation = db.session.query(Conversation).filter(Conversation.id == conversation_id).first()

        if conversation:
            # 会话已存在，更新基本信息
            conversation.name = conv_data["name"]
            if conv_data.get("summary"):
                conversation.summary = conv_data["summary"]
            return conversation

        # 创建新会话
        conversation = Conversation(
            id=conversation_id,
            app_id=app.id,
            app_model_config_id=app.app_model_config_id,
            model_provider=None,
            override_model_configs=None,
            model_id=None,
            mode=app.mode,
            name=conv_data["name"],
            summary=conv_data.get("summary"),
            inputs=conv_data.get("inputs", {}),
            introduction=None,
            system_instruction=None,
            system_instruction_tokens=0,
            status=ConversationStatus.NORMAL,
            invoke_from=None,
            from_source=ConversationFromSource.API,
            from_end_user_id=end_user.id,
            from_account_id=None,
            dialogue_count=0,
        )

        db.session.add(conversation)
        db.session.flush()

        return conversation

    @staticmethod
    def _create_messages(
        app: App, conversation: Conversation, end_user: EndUser, account_id: str, messages_data: list
    ) -> dict:
        """创建消息列表（基于 message_id 去重）"""
        stats = {"created": 0, "skipped": 0}
        
        # 获取会话中已存在的最后一条消息，用于建立父子关系
        last_message = (
            db.session.query(Message)
            .filter(Message.conversation_id == conversation.id)
            .order_by(Message.created_at.desc())
            .first()
        )
        
        previous_message_id = last_message.id if last_message else None

        for msg_data in messages_data:
            message_id = msg_data["message_id"]  # 必需字段

            # 检查消息是否已存在
            existing = db.session.query(Message).filter(Message.id == message_id).first()

            if existing:
                stats["skipped"] += 1
                # 如果消息已存在，更新 previous_message_id 以保持链条连续
                previous_message_id = message_id
                continue

            # 解析时间
            created_at = None
            if msg_data.get("created_at"):
                try:
                    created_at = datetime.fromisoformat(msg_data["created_at"].replace("Z", "+00:00"))
                except Exception:
                    pass

            # 判断消息来源
            from_source = ConversationFromSource(msg_data.get("from_source", "api"))
            from_account_id = None
            from_end_user_id = end_user.id

            if from_source == ConversationFromSource.CONSOLE:
                from_account_id = msg_data.get("from_account_id") or account_id
                from_end_user_id = None

            # 创建消息，设置 parent_message_id 以建立消息链
            message = Message(
                id=message_id,
                app_id=app.id,
                model_provider=None,
                model_id=None,
                override_model_configs=None,
                conversation_id=conversation.id,
                inputs={},
                query=msg_data.get("query", ""),
                message={},
                message_tokens=0,
                message_unit_price=0,
                message_price_unit=0.001,
                answer=msg_data.get("answer", ""),
                answer_tokens=0,
                answer_unit_price=0,
                answer_price_unit=0.001,
                parent_message_id=previous_message_id,  # 设置父消息ID
                provider_response_latency=0,
                total_price=0,
                currency="USD",
                status=MessageStatus.NORMAL,
                error=None,
                message_metadata=None,
                invoke_from=None,
                from_source=from_source,
                from_end_user_id=from_end_user_id,
                from_account_id=from_account_id,
                agent_based=False,
                workflow_run_id=None,
                app_mode=app.mode,
            )

            if created_at:
                message.created_at = created_at
                message.updated_at = created_at

            db.session.add(message)
            conversation.dialogue_count += 1
            stats["created"] += 1
            
            # 更新 previous_message_id 为当前消息，以便下一条消息引用
            previous_message_id = message_id

        db.session.flush()
        return stats
