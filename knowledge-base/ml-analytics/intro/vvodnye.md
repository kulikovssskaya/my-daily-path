---
title: "Вводные — Основы Data Science"
section: "Вводные"
summary: "Вводные понятия Data Science: методология CRISP-DM, data mining, стейкхолдеры и описательная статистика как отправная точка любого аналитического проекта."
tags: ["#DataScience", "#Analytics", "#CRISP-DM", "#Основы"]
source: "https://peat-possum-c31.notion.site/1d17ef40048944a9b40f4c92ea0715f3"
imported: "2026-07-03"
updated: "2026-07-03"
status: "ready"
---

# Вводные — Основы Data Science

> `#DataScience` `#Analytics` `#CRISP-DM` `#MLOps`
>
> Базовые понятия и методология, с которых начинается любой проект по анализу данных.

## Ключевые концепции

- **CRISP-DM** — основная методология анализа данных.
- **Data mining** — добыча данных (поиск закономерностей и взаимосвязей).
- **Стейкхолдеры** — люди, причастные к проекту.
- **Описательная статистика** — систематизация и описание данных.

## Подробное объяснение

### Методология CRISP-DM

CRISP-DM (Cross-Industry Standard Process for Data Mining) — итеративный процесс из шести фаз:

1. **Business Understanding** — понять заказчика, поставить цель бизнеса.
2. **Data Understanding** — собрать, исследовать, описать и проверить данные.
3. **Data Preparation** — очистка и подготовка данных.
4. **Modeling** — построение моделей.
5. **Evaluation** — оценка результатов относительно бизнес-целей.
6. **Deployment** — внедрение решения.

![Цикл CRISP-DM: шесть итеративных фаз от Business Understanding до Deployment](/kb-img/crisp-dm.svg)

> **Data mining** — «добыча данных»: поиск неочевидных закономерностей и
> взаимосвязей в больших объёмах данных.

### Участники проекта

**Стейкхолдер** — любой человек, причастный к проекту (заказчик, пользователь,
руководитель, команда). Понимание их интересов задаёт цели анализа.

### Описательная статистика

Описательная статистика включает:

- систематизацию данных;
- наглядное представление в виде графиков и таблиц;
- описание данных статистическими показателями (мерами) — среднее, медиана, мода, дисперсия и т.д.

### CRISP-DM и современный ML-цикл (2025–2026)

CRISP-DM остаётся полезной **концептуальной** картой, но в продакшене к ней
добавляют инженерные практики:

| Фаза CRISP-DM | Современное дополнение |
|---|---|
| Business Understanding | метрики продукта, compliance (GDPR), Responsible AI |
| Data Understanding | DuckDB/Polars для профилирования, data contracts |
| Data Preparation | dbt/Airflow, feature store, версионирование данных (DVC) |
| Modeling | experiment tracking (MLflow, W&B), reproducible notebooks |
| Evaluation | offline + online A/B, fairness, explainability (SHAP) |
| Deployment | CI/CD моделей, мониторинг дрейфа, переобучение по расписанию |

> Альтернативные методологии: **OSEMN** (Obtain → Scrub → Explore → Model → iNterpret),
> **TDSP** (Microsoft Team Data Science Process), **CRISP-ML(D)** — расширение
> CRISP-DM для ML с акцентом на мониторинг и MLOps.

```python
# Минимальный «скелет» проекта (не привязан к фреймворку)
# 1. business_metric = "retention_day_7"
# 2. eda_profile(df)          # пропуски, типы, дубликаты
# 3. features = build_features(df)
# 4. model = train_with_cv(features, target)
# 5. evaluate_on_holdout(model, test)
# 6. register_and_deploy(model) # MLflow + FastAPI / batch job
```

## Лучшие практики и подводные камни

- ✅ Начинайте с **Business Understanding** — без чёткой цели анализ бесполезен.
- ✅ CRISP-DM итеративен: возвраты к предыдущим фазам — норма.
- ⚠️ Не приступайте к моделированию, не поняв данные (фаза Data Understanding).

## Связи с другими темами

- [Machine Learning — Основы](../ml/ml-osnovy.md) — фазы Modeling и Evaluation. `#ML`
- [Pandas](../pandas/pandas-osnovy.md) — инструмент для Data Understanding и Preparation. `#Pandas`
- [Deployment](../deployment/deployment.md) — финальная фаза CRISP-DM. `#Deployment`

## Рекомендуемые источники

- 📘 [CRISP-DM (обзор)](https://en.wikipedia.org/wiki/Cross-industry_standard_process_for_data_mining)

## Примеры реальных кейсов

- **Прогноз оттока:** от постановки бизнес-цели (снизить отток) до внедрения модели удержания по CRISP-DM.

## История версий

| Дата | Изменение | Источник |
|------|-----------|----------|
| 2026-07-03 | Первичный импорт раздела Вводные | [Notion: Вводные](https://peat-possum-c31.notion.site/1d17ef40048944a9b40f4c92ea0715f3) |
| 2026-07-03 | Актуализация: CRISP-DM + MLOps-цикл, Responsible AI, OSEMN/TDSP | Редакция KB |
