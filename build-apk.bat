@echo off
echo Создание APK файла для MessengerExpo...
echo.
echo Шаг 1: Проверка зависимостей...
call npm install
echo.
echo Шаг 2: Создание production build...
call npx expo export --platform android
echo.
echo Шаг 3: Для создания APK файла выполните одно из следующих действий:
echo.
echo ВАРИАНТ 1 - Через EAS Build (рекомендуется):
echo 1. Зарегистрируйтесь на https://expo.dev
echo 2. Выполните: npx expo login
echo 3. Выполните: npx eas build --platform android --profile preview
echo.
echo ВАРИАНТ 2 - Через Expo Application Services:
echo 1. Откройте https://expo.dev/tools
echo 2. Загрузите ваш проект
echo 3. Выберите Android build
echo.
echo ВАРИАНТ 3 - Локальная сборка (требует Android SDK):
echo 1. Установите Android Studio
echo 2. Выполните: npx expo run:android --variant release
echo.
pause