# -*- coding: utf-8 -*-
"""OCR 识别（可选功能）。

原模块代码丢失，这里按前端与 ai_detect 的调用契约重建最小可用版本。
RapidOCR 是可选依赖：未安装时接口返回明确的 503，不再是 404 / 500。
"""
from flask import Blueprint, request, jsonify

from utils.decorators import login_required

ocr_bp = Blueprint("ocr", __name__)

_ENGINE = None
_ENGINE_CHECKED = False


def _get_ocr():
    """返回 callable(image_bytes) -> (text, elapse)；引擎不可用时返回 False。"""
    global _ENGINE, _ENGINE_CHECKED
    if not _ENGINE_CHECKED:
        _ENGINE_CHECKED = True
        try:
            from rapidocr_onnxruntime import RapidOCR

            engine = RapidOCR()

            def _run(data):
                import io
                import numpy as np
                from PIL import Image

                img = Image.open(io.BytesIO(data)).convert("RGB")
                result, elapse = engine(np.array(img))
                text = "\n".join(str(x[1]) for x in (result or []))
                return text, elapse

            _ENGINE = _run
        except Exception:
            _ENGINE = False
    return _ENGINE


@ocr_bp.post("/recognize")
@login_required
def recognize():
    ocr = _get_ocr()
    if not ocr:
        return jsonify({
            "code": 503,
            "msg": "OCR 引擎未安装（可选依赖 rapidocr_onnxruntime / Pillow / numpy），该功能当前不可用",
            "data": None,
        }), 503
    f = request.files.get("file") or request.files.get("image")
    if not f:
        return jsonify({"code": 400, "msg": "请上传图片", "data": None}), 400
    try:
        text, _ = ocr(f.read())
        return jsonify({"code": 0, "msg": "ok", "data": {"text": text, "items": []}})
    except Exception as e:
        return jsonify({"code": 500, "msg": f"识别失败: {e}", "data": None}), 500
