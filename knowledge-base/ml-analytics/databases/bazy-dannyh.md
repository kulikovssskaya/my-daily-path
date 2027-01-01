---
title: "Базы данных — ER-модель, OLTP/OLAP, ETL"
section: "БД"
summary: "Основы баз данных для аналитики: ER-модель и ER-диаграммы, различие OLTP и OLAP, OLAP-куб, схемы «звезда» и «снежинка», процесс ETL."
tags: ["#Databases", "#SQL", "#Analytics", "#OLAP", "#ETL"]
source: "https://peat-possum-c31.notion.site/7ddb789631fc4ad1aaa151542278c53e"
imported: "2026-07-03"
updated: "2026-07-03"
status: "ready"
---

# Базы данных — ER-модель, OLTP/OLAP, ETL

> `#Databases` `#SQL` `#Analytics` `#OLAP`
>
> Как организованы данные для транзакций и для аналитики.

## Ключевые концепции

- **ER-модель / ER-диаграмма** — сущности и связи между ними.
- **OLTP** — обработка транзакций (нормализованные данные).
- **OLAP** — аналитическая обработка (многомерные данные, OLAP-куб).
- **Схемы «звезда» и «снежинка»** — организация аналитического хранилища.
- **ETL** — extract, transform, load.

## Подробное объяснение

### ER-модель

- **ER-модель (Entity-Relationship)** — описание предметной области в терминах
  **сущностей** и **связей** между ними.
- **ER-диаграмма** — визуализация ER-модели (таблицы и связи).

### OLTP vs OLAP

| | **OLTP** | **OLAP** |
|---|---|---|
| Назначение | Обработка транзакций реального мира | Аналитические отчёты |
| Данные | Транзакционные | Многомерные (агрегаты) |
| Структура | Нормализованная | Денормализованная (звезда) |
| Пример | Оформление заказа | Отчёт о продажах по регионам |

![OLTP vs OLAP: транзакционная обработка vs аналитические запросы](/kb-img/oltp-olap.svg)

- **OLTP (OnLine Transaction Processing)** — эффективная обработка большого числа
  событий; требует **нормализации**. **Транзакция** — минимальная логическая
  операция: выполняется либо полностью, либо не выполняется вообще.
- **OLAP (OnLine Analytical Processing)** — упрощает подготовку аналитических
  отчётов. **OLAP-куб** — геометрическое представление многомерных данных.

### Схемы хранилища

![Схема «звезда»: fact-таблица в центре и dimension-таблицы вокруг](/kb-img/star-schema.svg)

- **Звезда (star schema)** — в центре одна таблица фактов, вокруг — таблицы
  измерений. **Денормализована** (быстрее для аналитики).
- **Снежинка (snowflake)** — измерения дополнительно нормализованы (меньше
  дублирования, но больше соединений).

### ETL и ELT (2025–2026)

**ETL (Extract, Transform, Load)** — извлечь данные из источников, преобразовать
к общему формату и загрузить в единую точку аналитической обработки (обычно —
корпоративное хранилище с OLAP-структурой).

**ELT (Extract, Load, Transform)** — сначала загружают сырые данные в Lake/Warehouse
(Parquet, Delta, Iceberg), трансформации выполняют SQL-инструментами (**dbt**).
Популярен при облачных DWH (Snowflake, BigQuery, Databricks).

```sql
-- Пример dbt-модели (упрощённо): витрина продаж
SELECT
    d.date_key,
    r.region_name,
    SUM(f.revenue) AS total_revenue
FROM {{ ref('fact_sales') }} f
JOIN {{ ref('dim_date') }} d ON f.date_key = d.date_key
JOIN {{ ref('dim_region') }} r ON f.region_key = r.region_key
GROUP BY 1, 2
```

## Практическая реализация (SQL)

```sql
-- View: именованная виртуальная таблица (результат SELECT)
CREATE VIEW salesmen_stats AS
SELECT salesman_id, COUNT(*) AS deals, SUM(amount) AS revenue
FROM sales
GROUP BY salesman_id;
```

## Лучшие практики и подводные камни

- ✅ OLTP — нормализуйте (3NF) для целостности транзакций.
- ✅ OLAP — денормализуйте (звезда) для скорости аналитических запросов.
- ⚠️ Не запускайте тяжёлую аналитику на боевой OLTP-базе — используйте отдельное хранилище.

## Связи с другими темами

- [Deployment](../deployment/deployment.md) — Data Warehouse, Data Lake, ETL-инструменты. `#Deployment`
- [API](../api/api.md) — доступ к данным через сервисы. `#API`
- [Airflow](../airflow/airflow.md) — оркестрация ETL-пайплайнов. `#Airflow`

## Рекомендуемые источники

- 📘 [Star Schema (Kimball)](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/)
- 📘 [PostgreSQL: CREATE VIEW](https://www.postgresql.org/docs/current/sql-createview.html)

## Примеры реальных кейсов

- **Витрина продаж:** ETL из CRM/ERP в хранилище со схемой «звезда» для BI-отчётов.
- **OLAP-куб:** анализ выручки по измерениям «время × регион × продукт».

## История версий

| Дата | Изменение | Источник |
|------|-----------|----------|
| 2026-07-03 | Первичный импорт раздела БД | [Notion: БД](https://peat-possum-c31.notion.site/7ddb789631fc4ad1aaa151542278c53e) |
| 2026-07-03 | Актуализация: ELT vs ETL, dbt, Parquet/Delta/Iceberg | Редакция KB |
