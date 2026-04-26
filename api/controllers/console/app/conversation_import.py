"""
Conversation Import API
会话导入接口
"""
import json
import logging

from flask import request
from flask_restx import Resource
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session
from werkzeug.exceptions import BadRequest, InternalServerError, NotFound

from controllers.common.schema import register_schema_models
from controllers.console import console_ns
from controllers.console.wraps import (
    account_initialization_required,
    setup_required,
)
from extensions.ext_database import db
from libs.login import current_user, login_required
from models.model import App
from services.conversation_import_service import ConversationImportService

logger = logging.getLogger(__name__)


class ConversationImportResponse(BaseModel):
    success: int = Field(..., description="成功导入的会话数")
    failed: int = Field(..., description="失败的会话数")
    messages_created: int = Field(..., description="创建的消息数")
    messages_skipped: int = Field(..., description="跳过的消息数")
    errors: list = Field(default_factory=list, description="错误列表")


register_schema_models(console_ns, ConversationImportResponse)


@console_ns.route("/apps/<uuid:app_id>/conversations/import")
class ConversationImportApi(Resource):
    @console_ns.doc("import_conversations")
    @console_ns.doc(description="导入会话数据")
    @console_ns.doc(params={"app_id": "Application ID"})
    @console_ns.doc(
        responses={
            200: "Success",
            400: "Bad Request",
            401: "Unauthorized",
            404: "App Not Found",
            500: "Internal Server Error",
        }
    )
    @login_required
    @account_initialization_required
    @setup_required
    def post(self, app_id):
        """
        导入会话数据

        支持 JSON 格式或文件上传
        """
        app_id = str(app_id)

        with Session(db.engine, expire_on_commit=False) as session:
            # 验证应用
            stmt = select(App).where(App.id == app_id)
            app_model = session.execute(stmt).scalar_one_or_none()

            if not app_model:
                raise NotFound("App not found")

        try:
            # 解析 JSON 数据
            if request.is_json:
                data = request.get_json()
            else:
                # 支持文件上传
                file = request.files.get("file")
                if not file:
                    raise BadRequest("No file or JSON data provided")
                try:
                    data = json.loads(file.read())
                except json.JSONDecodeError:
                    raise BadRequest("Invalid JSON format")

            # 执行导入
            results = ConversationImportService.import_conversations(
                app_id=app_id, account_id=str(current_user.id), data=data
            )

            return results, 200

        except ValueError as e:
            logger.exception("Failed to import conversations")
            raise BadRequest(str(e))
        except Exception as e:
            logger.exception("Internal server error when importing conversations")
            raise InternalServerError(str(e))
