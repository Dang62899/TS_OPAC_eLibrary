from django.http import HttpResponse
from django.test import RequestFactory, SimpleTestCase

from .security import SecurityHeadersMiddleware


class SecurityHeadersTests(SimpleTestCase):
    def test_icon_stylesheets_and_fonts_are_allowed(self):
        response = SecurityHeadersMiddleware(lambda request: HttpResponse())(
            RequestFactory().get("/")
        )
        directives = {
            parts[0]: parts[1:]
            for directive in response["Content-Security-Policy"].split(";")
            if (parts := directive.split())
        }
        for directive in ("style-src", "font-src"):
            self.assertIn("https://cdn.jsdelivr.net", directives[directive])
            self.assertIn("https://cdnjs.cloudflare.com", directives[directive])
            self.assertNotIn("*", directives[directive])
