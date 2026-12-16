#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Простий HTTP вебсервер для демонстрації перехоплення облікових даних
Лабораторна робота №2 з дисципліни «Технології захисту інформації»
Студент: Серебрянський Артем Олександрович (KN1-B23)
"""
import http.server
import socketserver
import urllib.parse

PORT = 8000

class LabHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        parsed_url = urllib.parse.urlparse(self.path)
        if parsed_url.path == '/login':
            params = urllib.parse.parse_qs(parsed_url.query)
            user = params.get('user', [''])[0]
            password = params.get('pass', [''])[0]
            print(f"[!] ОТРИМАНО ЗАПИТ НА ВХІД:")
            print(f"    Користувач: {user}")
            print(f"    Пароль:     {password}")
            
            self.send_response(200)
            self.send_header('Content-type', 'text/html; charset=utf-8')
            self.end_headers()
            response = f"<html><body><h2>Авторизація успішна!</h2><p>Ласкаво просимо, {user}!</p></body></html>"
            self.wfile.write(response.encode('utf-8'))
        else:
            super().do_GET()

if __name__ == '__main__':
    print(f"[*] Демонстраційний HTTP-сервер запущено на порті {PORT}...")
    print(f"[*] Відкрийте у браузері: http://10.10.10.2:{PORT}/login.html")
    with socketserver.TCPServer(("", PORT), LabHTTPRequestHandler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n[*] Сервер зупинено.")
