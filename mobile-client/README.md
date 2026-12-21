# Time2change Mobile

Мобильное приложение на Expo / React Native: дневник питания, профиль с дневными целями КБЖУ, календарь, тренировки и ручной трекер сна. Данные сохраняются на устройстве через AsyncStorage.

## Запуск

Для Expo SDK 58 используйте Node.js 22.13+, 24.3+ или 26+.

```bash
npm ci
npm start
```

В Expo откройте проект на телефоне или выберите Android / iOS. Проверки: `npm run typecheck` и `npm run lint`.

## Структура

```text
app/                       маршруты Expo Router и настройка навигации
src/
  features/
    diary/                 главный экран, добавление и удаление блюд
    sleep/                 ручные отметки сна, длительность и история
    profile/               форма характеристик тела и выбора цели
    calendar/              просмотр записей по датам
  domain/
    types.ts               общие типы данных
    profile.ts             значения по умолчанию и проверка профиля
    nutrition.ts           расчёт целей, выборка записей и суммы КБЖУ
  state/app-store.tsx      состояние приложения, действия, загрузка данных
  data/app-storage.ts      чтение, проверка и последовательное сохранение
  shared/
    ui/                    общий каркас экрана и сообщения о хранении
    theme/                 палитра
    lib/                   местная дата и её обновление
assets/                    иконки и изображения приложения
```

## Как добавлять функциональность

- Экран и его компоненты размещайте в `src/features/<название>/`. Маршрут в `app/` только экспортирует экран.
- Расчёты и правила, которые не зависят от React, добавляйте в `domain/`. Они не должны импортировать экраны или хранилище.
- Изменения данных выполняйте через действия `useAppStore()`. Компоненты не обращаются к AsyncStorage напрямую.
- Весь доступ к устройству для сохранения сосредоточен в `data/app-storage.ts`.
- Общий UI выносите в `shared/ui` при реальном повторном использовании. Стили конкретного компонента остаются рядом с ним.
- Импорты `@/…` указывают на `src/`. Внутри одного модуля допустимы относительные импорты.

Поток данных: экран → действие состояния → сохранение. Состояние использует чистые функции `domain`, а интерфейс получает готовые данные и цели.

## Данные и совместимость

Ключ `time2change:v1` и формат `{ dishes, profile }` сохранены. Рефакторинг не требует сбрасывать существующие записи. При изменении формата нужна миграция в `data/`, а не новый пустой ключ.

Формы открываются после загрузки профиля. Ошибка чтения не приводит к перезаписи сохранённых данных значениями по умолчанию. Ошибка записи видна в интерфейсе; сохранение можно повторить. Записи выполняются последовательно.

Новые блюда получают местную дату устройства. Старые даты сохранены как есть: восстановить их часовой пояс без времени записи невозможно. Главная страница показывает только текущий день, календарь — выбранный день; список позволяет удалять записи из всей истории.

Сон отмечается вручную на вкладке «Сон». Приложение хранит ISO-время засыпания и пробуждения, показывает длительность и среднюю продолжительность записей за последние семь дней. Старые сохранённые данные автоматически получают пустой список сна.

Формула целей и её коэффициенты сохранены в `domain/nutrition.ts`. Это существующая ориентировочная модель приложения; её изменение выполняется отдельно от UI.

## Accounts and sync

Set `EXPO_PUBLIC_API_URL` in `.env.local` to the server origin (for example `https://api.example.com`). Restart Expo after editing the value. Development builds may use `http://127.0.0.1:3000` when the API runs on the same host as the client. A physical phone needs a reachable HTTPS endpoint. When developing the web client, include its origin in the server's `ALLOWED_ORIGINS`.

Guest use is the default and does not require an account. Open the account controls by tapping the nickname in Profile, then sign in or create an account with a nickname and password to sync across devices. The editable display name is independent of the nickname used for sign-in. Native builds store the active session in SecureStore. The web session lasts until the page is reloaded or closed.

Guest data and each account's offline copy are stored separately. An empty account can import a copy of the guest workspace from Profile. Edits are saved locally before being uploaded, and sync attempts resume when the app returns to the foreground. Profile also has a manual sync action.

If a different server revision conflicts with local edits, the app keeps both copies and pauses uploads. It does not merge conflicting snapshots automatically. Signing out hides that account's local copy and leaves pending edits available after signing back into the same account.

## Food photo recognition

Sign in and open **Add food → By photo**. Take a picture on a phone or choose an image from the gallery or browser. Meal photos suggest catalog search terms. Nutrition labels can fill in editable values per 100 g. Confirm the products or label values and enter the portion weight before saving.

The client uses the account server configured in `EXPO_PUBLIC_API_URL`. Enable recognition with `OPENAI_API_KEY` on that server as described in the [server setup](../server/README.md). Never add this key to the mobile or web environment. An existing standalone Android installation needs a new build to include the image picker.
