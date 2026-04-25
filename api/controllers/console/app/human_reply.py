"""
Human Reply API
客服工作台人工回复接口
"""
import logging

from flask import request
from flask_restx import Resource
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session
from werkzeug.exceptions import BadRequest, InternalServerError, NotFound

from controllers.common.schema import register_schema_models
from controllers.console import console_ns
from controllers.console.app.error import AppUnavailableError
from controllers.console.wraps import (
    account_initialization_required,
    setup_required,
)
from extensions.ext_database import db
from libs.login import current_user, login_required
from models.model import App, AppMode, Conversation
from services.human_message_service import HumanMessageService

logger = logging.getLogger(__name__)


class HumanReplyPayload(BaseModel):
    conversation_id: str = Field(..., description="会话ID")
    answer: str = Field(..., description="人工回复内容")
    query: str = Field(default="", description="客户问题（可选）")
    parent_message_id: str | None = Field(default=None, description="上一条消息ID（可选）")


register_schema_models(console_ns, HumanReplyPayload)


@console_ns.route("/apps/<uuid:app_id>/human-reply")
class HumanReplyApi(Resource):
    @console_ns.doc("human_reply")
    @console_ns.doc(description="客服工作台人工回复")
    @console_ns.doc(params={"app_id": "Application ID"})
    @console_ns.expect(console_ns.models[HumanReplyPayload.__name__])
    @console_ns.doc(
        responses={
            200: "Success",
            400: "Bad Request",
            401: "Unauthorized",
            404: "Conversation Not Found",
            500: "Internal Server Error",
        }
    )
    @login_required
    @account_initialization_required
    @setup_required
    def post(self, app_id):
        """
        客服工作台人工回复

        发送人工回复消息到指定会话
        """
        app_id = str(app_id)

        with Session(db.engine, expire_on_commit=False) as session:
            # 验证应用
            stmt = select(App).where(App.id == app_id)
            app_model = session.execute(stmt).scalar_one_or_none()
            
            if not app_model:
                raise NotFound("App not found")

            # 验证应用模式
            app_mode = AppMode.value_of(app_model.mode)
            if app_mode not in {AppMode.CHAT, AppMode.AGENT_CHAT, AppMode.ADVANCED_CHAT}:
                raise AppUnavailableError("Only chat applications support human reply")

            # 解析请求
            payload = HumanReplyPayload.model_validate(request.json or {})

            # 验证会话
            stmt = select(Conversation).where(
                Conversation.id == payload.conversation_id,
                Conversation.app_id == app_id
            )
            conversation = session.execute(stmt).scalar_one_or_none()

            if not conversation:
                raise NotFound("Conversation not found")

        try:
            # 插入人工回复
            message = HumanMessageService.insert_human_message(
                conversation_id=payload.conversation_id,
                query=payload.query,
                answer=payload.answer,
                parent_message_id=payload.parent_message_id,
                from_account_id=str(current_user.id),
            )

            return {
                "result": "success",
                "message_id": message.id,
                "conversation_id": message.conversation_id,
                "answer": message.answer,
                "created_at": message.created_at.isoformat(),
            }

        except ValueError as e:
            logger.exception("Failed to insert human message")
            raise BadRequest(str(e))
        except Exception as e:
            logger.exception("Internal server error when inserting human message")
            raise InternalServerError(str(e))
