"""Сервер GitHub рисует без видеокарты и в 4–5 раз медленнее компьютера автора: снимок страницы ждём дольше. Сами проверки не меняются."""
try:
    from playwright.async_api import Page
    _s = Page.screenshot
    async def shot(self, **k): k.setdefault('timeout', 240000); return await _s(self, **k)
    Page.screenshot = shot
except Exception: pass
