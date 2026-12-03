@echo off
chcp 65001 >nul
title DynastyRPG — Сервер для гри на телефоні
node "%~dp0scripts\phone_server.js"
pause
