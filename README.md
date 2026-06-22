# Система автоматизированного эко-аудита React-приложений

Готовый дипломный кейс по теме:
**«Разработка и реализация системы автоматизированного эко-аудита клиентской части веб-приложений: кейс React-приложений»**.

Проект состоит из:
- `backend` — API на Go для расчёта eco-score, класса устойчивости и рекомендаций.
- `frontend` — React-интерфейс с современным dashboard-дизайном и графиками.
- `docs/diploma.md` — полностью оформленный текст пояснительной записки.

## 1) Быстрый запуск

### Backend (Go)
```bash
cd backend
go run .
```

API: `http://localhost:8080/api/v1/audit`  
Health: `http://localhost:8080/api/v1/health`

### Frontend (React)
```bash
cd frontend
npm install
npm run dev
```

UI: `http://localhost:5173`

## 2) Деплой

### Backend на Render

1. Создать новый Blueprint/Web Service из репозитория `romangergovskiy/eco-audit`.
2. Render автоматически прочитает `render.yaml`.
3. После деплоя скопировать URL backend, например:
   `https://eco-audit-api.onrender.com`.

### Frontend на Vercel

1. Import Project из GitHub-репозитория `romangergovskiy/eco-audit`.
2. Root Directory: `frontend`.
3. Build Command: `npm run build`.
4. Output Directory: `dist`.
5. Environment Variable:
   `VITE_API_URL=https://<render-backend-url>/api/v1/audit`.

После изменения `VITE_API_URL` нужно выполнить redeploy frontend.

## 3) Что умеет система

- принимает набор метрик клиентской части React-приложения;
- рассчитывает интегральный показатель `ecoScore` от 0 до 100;
- присваивает класс энергоэффективности (`A+ ... E`);
- оценивает годовой углеродный след по метрике `gCO2/visit`;
- формирует приоритетные рекомендации (`high`, `medium`, `low`);
- визуализирует breakdown по 4 категориям: bundle, images, scripts, hosting.

## 4) Пример запроса к API

```bash
curl -X POST http://localhost:8080/api/v1/audit \
  -H "Content-Type: application/json" \
  -d '{
    "applicationName":"React Commerce",
    "targetUrl":"https://react-commerce.example",
    "bundleSizeKb":920,
    "jsRequests":34,
    "imageCount":42,
    "unoptimizedImages":18,
    "thirdPartyScripts":5,
    "lighthouseScore":68,
    "carbonPerVisitGco2":2.4,
    "usesLazyLoading":true,
    "usesCodeSplitting":false,
    "usesGreenHosting":false
  }'
```


