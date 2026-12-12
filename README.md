# Кристине — сайт-письмо

Пошаговый сайт: сердце из частиц, мысли по одной, конверт с письмом на трёх страницах,
воспоминания, обещания и финальный вопрос с кнопкой «Нет», которая убегает.

Всё листается кнопкой «Дальше», страница не прокручивается.

## Что где лежит

```
heart-site/
├─ index.html            — разметка (трогать почти не нужно)
├─ css/style.css         — оформление
├─ js/content.js         — ВЕСЬ ТЕКСТ ЗДЕСЬ
├─ js/app.js             — логика (шаги, анимации, кнопки)
├─ assets/qr/heart-qr.png   — QR-открытка
├─ assets/og.jpg            — превью ссылки в Telegram
└─ tools/make_qr.py         — пересобрать QR и превью под новую ссылку
```

## Как править текст

Открыть `js/content.js` и заменить:

- `pageTitle`, `hero` — заголовок вкладки и первый экран;
- `lines` — строки, которые идут по одной (каждая = отдельный экран);
- `letter.paragraphs` — само письмо (каждый элемент массива = абзац,
  по два абзаца на страницу);
- `letter.signature` — подпись;
- `memories` — карточки-воспоминания;
- `promises` — «чего я хочу»;
- `final.dodge` — фразы на убегающей кнопке «Нет»;
- `tg.link` — ссылка на Telegram (сейчас там твой профиль @cat_snoopy).

## Как посмотреть локально

Двойной клик по `index.html`.

Проверить на телефоне в той же Wi-Fi:

```powershell
cd heart-site
py -m http.server 8000
```

На телефоне открыть `http://<ip-компьютера>:8000` (ip узнать: `ipconfig`).

## QR-открытка и превью

После публикации пересобрать под реальную ссылку:

```powershell
py tools/make_qr.py https://<логин>.github.io/for-her/
```

Проверит, что QR читается, и перезапишет `assets/qr/heart-qr.png` и `assets/og.jpg`.
QR можно распечатать или показать с телефона — она наведёт камеру и попадёт на сайт.

## Как выложить на GitHub Pages

1. github.com → **New repository** → имя `for-her` → **Public** → Create.
2. На странице репозитория: **uploading an existing file**.
3. Перетащить содержимое папки `heart-site` (не саму папку): `index.html`, `css`, `js`, `assets`
   (папку `tools` и `README.md` можно не загружать).
4. **Commit changes**.
5. Settings → Pages → Source: **Deploy from a branch** → Branch `main`, папка `/ (root)` → Save.
6. Через минуту ссылка: `https://<логин>.github.io/for-her/`.

После публикации в `index.html` поправить `og:image` на полный адрес:
`https://<логин>.github.io/for-her/assets/og.jpg`.
