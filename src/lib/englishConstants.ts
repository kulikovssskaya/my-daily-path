import type { EnglishCategory, EnglishDifficulty, EnglishVocabWord } from "@/types";
import { uid } from "@/lib/utils";
import { categoryMixTargets, shuffled } from "@/lib/englishVocabMix";

export const ENGLISH_CATEGORY_LABELS: Record<EnglishCategory, string> = {
  everyday: "Everyday English",
  it: "IT & Tech",
  ml: "Machine Learning",
  analytics: "Data Analytics",
  phrasal: "Phrasal Verbs",
  idiom: "Idioms",
};

export const ALL_ENGLISH_CATEGORIES: EnglishCategory[] = [
  "everyday",
  "it",
  "ml",
  "analytics",
  "phrasal",
  "idiom",
];

const FALLBACK_EVERYDAY: Omit<EnglishVocabWord, "id" | "createdAt">[] = [
  { term: "make sense", translationRu: "иметь смысл, быть понятным", definition: "to be logical or understandable", example: "These numbers do not make sense yet.", category: "everyday", difficulty: "B1" },
  { term: "figure out", translationRu: "разобраться, понять", definition: "to understand or solve something", example: "I need to figure out what went wrong.", category: "phrasal", difficulty: "B1" },
  { term: "run into", translationRu: "случайно встретить; столкнуться с", definition: "to meet someone or face a problem by chance", example: "I ran into an old friend at the store.", category: "phrasal", difficulty: "B1" },
  { term: "look up", translationRu: "найти (в словаре, в интернете)", definition: "to search for information", example: "She looked up the address online.", category: "phrasal", difficulty: "B1" },
  { term: "come across", translationRu: "наткнуться на, случайно найти", definition: "to find something by chance", example: "I came across a nice cafe near my place.", category: "phrasal", difficulty: "B1" },
  { term: "keep track of", translationRu: "следить за, учитывать", definition: "to monitor or remember something over time", example: "I keep track of my spending in an app.", category: "phrasal", difficulty: "B1" },
  { term: "on the same page", translationRu: "договориться; понимать друг друга одинаково", definition: "to agree or share the same understanding", example: "Let's get on the same page before we book tickets.", category: "idiom", difficulty: "B1" },
  { term: "by the way", translationRu: "кстати", definition: "used to add a related remark", example: "By the way, did you buy milk?", category: "idiom", difficulty: "B1" },
  { term: "grocery shopping", translationRu: "покупка продуктов", definition: "buying food at a supermarket", example: "I do grocery shopping on Sundays.", category: "everyday", difficulty: "B1" },
  { term: "commute", translationRu: "дорога на работу / учёбу", definition: "regular travel to work or school", example: "My commute takes about forty minutes.", category: "everyday", difficulty: "B1" },
  { term: "chores", translationRu: "домашние дела", definition: "routine housework", example: "I do chores on Sunday mornings.", category: "everyday", difficulty: "B1" },
  { term: "appointment", translationRu: "запись (к врачу и т.п.)", definition: "a scheduled visit or meeting", example: "I have a dentist appointment at noon.", category: "everyday", difficulty: "B1" },
  { term: "take out the trash", translationRu: "вынести мусор", definition: "to remove garbage from home", example: "Could you take out the trash tonight?", category: "everyday", difficulty: "B1" },
  { term: "catch up", translationRu: "пообщаться (после перерыва); наверстать", definition: "to talk after time apart, or get up to date", example: "Let's catch up over coffee this week.", category: "phrasal", difficulty: "B1" },
  { term: "work out", translationRu: "получиться; тренироваться", definition: "to succeed, or to exercise", example: "Everything worked out in the end.", category: "phrasal", difficulty: "B1" },
  { term: "show up", translationRu: "прийти, появиться", definition: "to arrive", example: "He showed up late to the party.", category: "phrasal", difficulty: "B1" },
  { term: "get along with", translationRu: "ладить с кем-то", definition: "to have a good relationship", example: "I get along with my neighbors.", category: "phrasal", difficulty: "B1" },
  { term: "in a hurry", translationRu: "тороплиться, спешить", definition: "needing to move or act quickly", example: "Sorry, I'm in a hurry to catch the bus.", category: "idiom", difficulty: "B1" },
  { term: "once in a while", translationRu: "время от времени", definition: "sometimes, but not often", example: "We eat out once in a while.", category: "idiom", difficulty: "B1" },
  { term: "day off", translationRu: "выходной", definition: "a day when you do not work", example: "I'm taking a day off on Friday.", category: "everyday", difficulty: "B1" },
  { term: "run out of", translationRu: "закончиться (чего-то)", definition: "to have no more of something", example: "We ran out of coffee this morning.", category: "phrasal", difficulty: "B1" },
  { term: "put off", translationRu: "отложить", definition: "to delay doing something", example: "Don't put off calling the doctor.", category: "phrasal", difficulty: "B1" },
  { term: "hang out", translationRu: "тусоваться, проводить время", definition: "to spend time relaxing with others", example: "We hung out at the park on Saturday.", category: "phrasal", difficulty: "B1" },
  { term: "pick up", translationRu: "забрать; купить по пути", definition: "to collect someone or something", example: "Can you pick up milk on your way home?", category: "phrasal", difficulty: "B1" },
  { term: "look after", translationRu: "присматривать за", definition: "to take care of someone or something", example: "Can you look after my cat this weekend?", category: "phrasal", difficulty: "B1" },
  { term: "give up", translationRu: "сдаться, бросить", definition: "to stop trying or quit a habit", example: "Don't give up — try one more time.", category: "phrasal", difficulty: "B1" },
  { term: "on my way", translationRu: "уже еду / иду", definition: "currently going somewhere", example: "I'm on my way — see you in ten minutes.", category: "idiom", difficulty: "B1" },
  { term: "no big deal", translationRu: "не страшно, ерунда", definition: "something is not important or serious", example: "It's no big deal if we're a bit late.", category: "idiom", difficulty: "B1" },
  { term: "take a break", translationRu: "сделать перерыв", definition: "to rest for a short time", example: "Let's take a break and get some water.", category: "everyday", difficulty: "B1" },
  { term: "check out", translationRu: "посмотреть, заценить", definition: "to look at or try something", example: "Check out this new bakery near the station.", category: "phrasal", difficulty: "B1" },
  { term: "run late", translationRu: "опаздывать", definition: "to be behind schedule", example: "Sorry, I'm running late — start without me.", category: "everyday", difficulty: "B1+" },
  { term: "a tight budget", translationRu: "ограниченный бюджет, денег впритык", definition: "very little money available to spend", example: "We're on a tight budget this month.", category: "everyday", difficulty: "B1+" },
  { term: "afford", translationRu: "позволить себе (по деньгам)", definition: "to have enough money for something", example: "I can't afford a new laptop right now.", category: "everyday", difficulty: "B1" },
  { term: "landlord", translationRu: "арендодатель, хозяин квартиры", definition: "a person who rents out a home", example: "The landlord promised to fix the heating.", category: "everyday", difficulty: "B1+" },
  { term: "deposit", translationRu: "залог, депозит", definition: "money paid first, returned later or kept as security", example: "We'll get the deposit back when we move out.", category: "everyday", difficulty: "B1+" },
  { term: "leak", translationRu: "протечка; протекать", definition: "a hole that lets water or gas escape", example: "There's a leak under the kitchen sink.", category: "everyday", difficulty: "B2" },
  { term: "plumber", translationRu: "сантехник", definition: "a person who fixes water pipes", example: "We need to call a plumber about the shower.", category: "everyday", difficulty: "B1+" },
  { term: "out of order", translationRu: "не работает, сломан", definition: "not working, usually about a machine", example: "The lift is out of order again.", category: "everyday", difficulty: "B1" },
  { term: "refund", translationRu: "возврат денег", definition: "money given back for a returned item", example: "I asked for a refund because the shoes were too small.", category: "everyday", difficulty: "B1+" },
  { term: "receipt", translationRu: "чек", definition: "a paper proving you paid", example: "Keep the receipt in case you want to return it.", category: "everyday", difficulty: "B1" },
  { term: "on sale", translationRu: "со скидкой", definition: "available at a lower price", example: "These jackets are on sale this week.", category: "everyday", difficulty: "B1" },
  { term: "rip-off", translationRu: "обдираловка, грабёж", definition: "something that costs far too much", example: "Ten dollars for a coffee? That's a rip-off.", category: "everyday", difficulty: "B2" },
  { term: "try on", translationRu: "примерить", definition: "to put on clothes to see if they fit", example: "Can I try on this jacket in a medium?", category: "phrasal", difficulty: "B1" },
  { term: "fit", translationRu: "подходить по размеру", definition: "to be the right size", example: "These jeans don't fit me anymore.", category: "everyday", difficulty: "B1" },
  { term: "book a table", translationRu: "забронировать столик", definition: "to reserve a place at a restaurant", example: "I'll book a table for seven o'clock.", category: "everyday", difficulty: "B1" },
  { term: "split the bill", translationRu: "разделить счёт", definition: "to share the cost of a meal", example: "Shall we split the bill?", category: "everyday", difficulty: "B1+" },
  { term: "leftovers", translationRu: "остатки еды", definition: "food not eaten at a meal, kept for later", example: "We had leftovers from Sunday for lunch.", category: "everyday", difficulty: "B1+" },
  { term: "starving", translationRu: "умираю с голоду", definition: "very hungry (informal)", example: "I skipped lunch, so I'm starving.", category: "everyday", difficulty: "B1+" },
  { term: "craving", translationRu: "сильное желание (съесть что-то)", definition: "a strong wish for a specific food or thing", example: "I have a craving for something sweet.", category: "everyday", difficulty: "B2" },
  { term: "cut down on", translationRu: "сократить (потребление)", definition: "to eat, drink or do less of something", example: "I'm trying to cut down on sugar.", category: "phrasal", difficulty: "B1+" },
  { term: "come down with", translationRu: "заболеть (чем-то)", definition: "to start to have an illness", example: "I think I'm coming down with a cold.", category: "phrasal", difficulty: "B2" },
  { term: "sore throat", translationRu: "боль в горле", definition: "pain in the throat, often with a cold", example: "I've had a sore throat since Monday.", category: "everyday", difficulty: "B1" },
  { term: "prescription", translationRu: "рецепт (от врача)", definition: "a doctor's written order for medicine", example: "You need a prescription for these pills.", category: "everyday", difficulty: "B1+" },
  { term: "side effects", translationRu: "побочные эффекты", definition: "unwanted effects of a medicine", example: "Does this medicine have any side effects?", category: "everyday", difficulty: "B1+" },
  { term: "recover", translationRu: "поправиться, восстановиться", definition: "to become healthy again", example: "It took me a week to fully recover.", category: "everyday", difficulty: "B1+" },
  { term: "exhausted", translationRu: "вымотанный, без сил", definition: "extremely tired", example: "I was exhausted after the long flight.", category: "everyday", difficulty: "B1+" },
  { term: "oversleep", translationRu: "проспать", definition: "to sleep longer than you planned", example: "I overslept and missed the first train.", category: "everyday", difficulty: "B1+" },
  { term: "jet lag", translationRu: "сбой режима после перелёта", definition: "tiredness after flying across time zones", example: "I still have jet lag after the trip.", category: "everyday", difficulty: "B1+" },
  { term: "carry-on", translationRu: "ручная кладь", definition: "a small bag you take into the plane cabin", example: "I only travel with a carry-on.", category: "everyday", difficulty: "B1+" },
  { term: "delayed", translationRu: "задержан (рейс, поезд)", definition: "later than planned", example: "Our flight was delayed by two hours.", category: "everyday", difficulty: "B1" },
  { term: "get stuck in traffic", translationRu: "застрять в пробке", definition: "to be unable to move because of many cars", example: "I got stuck in traffic for an hour.", category: "everyday", difficulty: "B1+" },
  { term: "give someone a lift", translationRu: "подвезти кого-то", definition: "to take someone somewhere in your car", example: "Can you give me a lift to the station?", category: "everyday", difficulty: "B1+" },
  { term: "drop off", translationRu: "подбросить, высадить; завезти", definition: "to take someone or something to a place and leave", example: "I'll drop you off at the airport.", category: "phrasal", difficulty: "B1+" },
  { term: "sort out", translationRu: "уладить, разобраться с", definition: "to deal with a problem or organise something", example: "I need to sort out my visa this week.", category: "phrasal", difficulty: "B1+" },
  { term: "fill in", translationRu: "заполнить (форму)", definition: "to write information in a form", example: "Please fill in this form and sign it.", category: "phrasal", difficulty: "B1" },
  { term: "queue", translationRu: "очередь; стоять в очереди", definition: "a line of people waiting", example: "There was a long queue at the post office.", category: "everyday", difficulty: "B1" },
  { term: "cancel a subscription", translationRu: "отменить подписку", definition: "to stop a regular paid service", example: "I cancelled my gym subscription.", category: "everyday", difficulty: "B1+" },
  { term: "overcharge", translationRu: "взять лишние деньги, обсчитать", definition: "to ask someone to pay too much", example: "I think the taxi driver overcharged us.", category: "everyday", difficulty: "B2" },
  { term: "make a complaint", translationRu: "подать жалобу, пожаловаться", definition: "to formally say you are unhappy with a service", example: "I made a complaint about the late delivery.", category: "everyday", difficulty: "B1+" },
  { term: "turn down", translationRu: "отказать, отклонить; сделать тише", definition: "to refuse an offer; to lower the volume", example: "She turned down the job offer.", category: "phrasal", difficulty: "B1+" },
  { term: "look forward to", translationRu: "ждать с нетерпением", definition: "to feel happy about something in the future", example: "I'm looking forward to the weekend.", category: "phrasal", difficulty: "B1" },
  { term: "call off", translationRu: "отменить (мероприятие)", definition: "to cancel a planned event", example: "They called off the picnic because of rain.", category: "phrasal", difficulty: "B1+" },
  { term: "make it", translationRu: "успеть; смочь прийти", definition: "to arrive in time or be able to attend", example: "Sorry, I can't make it tonight.", category: "everyday", difficulty: "B1+" },
  { term: "rain check", translationRu: "давай в другой раз", definition: "a polite way to postpone an invitation", example: "Can I take a rain check on dinner?", category: "idiom", difficulty: "B2" },
  { term: "fall out with", translationRu: "поссориться с", definition: "to argue and stop being friendly", example: "He fell out with his brother over money.", category: "phrasal", difficulty: "B2" },
  { term: "make up", translationRu: "помириться; выдумать", definition: "to become friends again after an argument", example: "They argued but made up the next day.", category: "phrasal", difficulty: "B1+" },
  { term: "upset", translationRu: "расстроенный", definition: "unhappy or worried because of something", example: "She was upset that nobody called her.", category: "everyday", difficulty: "B1" },
  { term: "relieved", translationRu: "с облегчением, успокоенный", definition: "happy because a worry has gone", example: "I was relieved when the test results came back.", category: "everyday", difficulty: "B1+" },
  { term: "overwhelmed", translationRu: "перегружен, не справляюсь", definition: "feeling there is too much to deal with", example: "I feel overwhelmed with everything this week.", category: "everyday", difficulty: "B2" },
  { term: "get on my nerves", translationRu: "действовать на нервы", definition: "to annoy someone", example: "The noise from upstairs gets on my nerves.", category: "idiom", difficulty: "B1+" },
  { term: "considerate", translationRu: "внимательный, тактичный", definition: "thinking about other people's feelings", example: "It was considerate of you to call.", category: "everyday", difficulty: "B2" },
  { term: "reliable", translationRu: "надёжный", definition: "someone or something you can trust", example: "She's the most reliable person on our team.", category: "everyday", difficulty: "B1+" },
  { term: "stubborn", translationRu: "упрямый", definition: "refusing to change your mind", example: "My dad is too stubborn to ask for directions.", category: "everyday", difficulty: "B1+" },
  { term: "outgoing", translationRu: "общительный", definition: "friendly and enjoying meeting people", example: "He's outgoing and makes friends easily.", category: "everyday", difficulty: "B1+" },
  { term: "settle in", translationRu: "обжиться, освоиться", definition: "to become comfortable in a new place", example: "How are you settling in to the new flat?", category: "phrasal", difficulty: "B2" },
  { term: "neighbourhood", translationRu: "район, окрестности", definition: "the area around where you live", example: "It's a quiet neighbourhood with lots of parks.", category: "everyday", difficulty: "B1" },
  { term: "within walking distance", translationRu: "в шаговой доступности", definition: "close enough to walk to", example: "The gym is within walking distance.", category: "everyday", difficulty: "B1+" },
  { term: "pouring", translationRu: "льёт как из ведра", definition: "raining very heavily", example: "Take an umbrella — it's pouring outside.", category: "everyday", difficulty: "B1+" },
  { term: "chilly", translationRu: "прохладно, зябко", definition: "unpleasantly cold", example: "It's a bit chilly this morning.", category: "everyday", difficulty: "B1" },
  { term: "procrastinate", translationRu: "откладывать на потом, прокрастинировать", definition: "to delay doing something you should do", example: "I always procrastinate before deadlines.", category: "everyday", difficulty: "B2" },
  { term: "get into the habit of", translationRu: "завести привычку", definition: "to start doing something regularly", example: "I got into the habit of walking after dinner.", category: "everyday", difficulty: "B1+" },
  { term: "stick to", translationRu: "придерживаться", definition: "to continue doing what you planned", example: "It's hard to stick to a diet on holiday.", category: "phrasal", difficulty: "B1+" },
  { term: "keep in touch", translationRu: "оставаться на связи", definition: "to continue to communicate", example: "Let's keep in touch after you move.", category: "everyday", difficulty: "B1" },
  { term: "it's up to you", translationRu: "решать тебе", definition: "you can decide", example: "Pizza or sushi? It's up to you.", category: "idiom", difficulty: "B1" },
  { term: "fair enough", translationRu: "справедливо, логично", definition: "that is reasonable; I accept it", example: "You're tired? Fair enough, let's go home.", category: "idiom", difficulty: "B1+" },
  { term: "I'm not bothered", translationRu: "мне всё равно", definition: "I don't mind or care", example: "We can go anywhere — I'm not bothered.", category: "idiom", difficulty: "B2" },
  { term: "tidy up", translationRu: "прибраться", definition: "to make a place clean and organised", example: "Let's tidy up before the guests arrive.", category: "phrasal", difficulty: "B1" },
  { term: "throw away", translationRu: "выбросить", definition: "to put something in the rubbish", example: "Don't throw away the box yet.", category: "phrasal", difficulty: "B1" },
  { term: "parcel", translationRu: "посылка", definition: "a package sent by post", example: "A parcel arrived for you this morning.", category: "everyday", difficulty: "B1" },
  { term: "track an order", translationRu: "отслеживать заказ", definition: "to check where a delivery is", example: "You can track your order in the app.", category: "everyday", difficulty: "B1+" },
];

const FALLBACK_TECH: Omit<EnglishVocabWord, "id" | "createdAt">[] = [
  { term: "deploy", translationRu: "развернуть", definition: "to put software into production", example: "We will deploy the API after testing.", category: "it", difficulty: "B1+" },
  { term: "overfitting", translationRu: "переобучение", definition: "when a model learns training noise too well", example: "Regularization helps reduce overfitting.", category: "ml", difficulty: "B2" },
  { term: "throughput", translationRu: "пропускная способность", definition: "amount of work completed in a period", example: "Pipeline throughput dropped after the schema change.", category: "analytics", difficulty: "B2" },
  { term: "stakeholder", translationRu: "заинтересованная сторона", definition: "person with interest in a project outcome", example: "Stakeholders asked for a clearer dashboard.", category: "analytics", difficulty: "B1+" },
  { term: "latency", translationRu: "задержка", definition: "time delay in a system", example: "High latency hurts the user experience.", category: "it", difficulty: "B1+" },
  { term: "feature engineering", translationRu: "конструирование признаков", definition: "creating input variables for ML models", example: "Feature engineering improved recall.", category: "ml", difficulty: "B2" },
  { term: "bottleneck", translationRu: "узкое место", definition: "a point that limits overall performance", example: "The database became the main bottleneck.", category: "it", difficulty: "B1+" },
  { term: "churn rate", translationRu: "отток клиентов", definition: "percentage of customers who stop using a product", example: "Churn rate rose after the pricing change.", category: "analytics", difficulty: "B2" },
  { term: "inference", translationRu: "вывод модели", definition: "using a trained model to make predictions", example: "Inference runs on a separate GPU cluster.", category: "ml", difficulty: "B2" },
  { term: "rollback", translationRu: "откат", definition: "reverting to a previous version", example: "We did a rollback after the failed release.", category: "it", difficulty: "B1+" },
  { term: "cohort analysis", translationRu: "когортный анализ", definition: "tracking groups over time", example: "Cohort analysis showed retention improved.", category: "analytics", difficulty: "B2" },
  { term: "hyperparameter", translationRu: "гиперпараметр", definition: "a setting configured before training", example: "We tuned the learning rate hyperparameter.", category: "ml", difficulty: "B2" },
  { term: "scalable", translationRu: "масштабируемый", definition: "able to handle growth", example: "We need a scalable ingestion pipeline.", category: "it", difficulty: "B1+" },
  { term: "funnel", translationRu: "воронка", definition: "stages users pass through toward a goal", example: "The signup funnel has a sharp drop at step two.", category: "analytics", difficulty: "B1+" },
  { term: "embedding", translationRu: "эмбеддинг", definition: "a dense vector representation of data", example: "We store user embeddings for recommendations.", category: "ml", difficulty: "B2" },
  { term: "data pipeline", translationRu: "конвейер данных", definition: "automated flow of data between systems", example: "The data pipeline runs every night.", category: "analytics", difficulty: "B1+" },
  { term: "refactor", translationRu: "рефакторить", definition: "to restructure code without changing behavior", example: "We refactored the service before adding features.", category: "it", difficulty: "B1+" },
  { term: "precision and recall", translationRu: "точность и полнота", definition: "metrics for classification quality", example: "We balanced precision and recall for fraud detection.", category: "ml", difficulty: "B2" },
  { term: "A/B test", translationRu: "A/B-тест", definition: "comparing two versions to measure impact", example: "We ran an A/B test on the landing page.", category: "analytics", difficulty: "B1+" },
  { term: "microservice", translationRu: "микросервис", definition: "a small independent software service", example: "Auth was moved into a separate microservice.", category: "it", difficulty: "B1+" },
  { term: "gradient descent", translationRu: "градиентный спуск", definition: "an optimization method for training models", example: "Gradient descent updated the weights each epoch.", category: "ml", difficulty: "B2" },
  { term: "dashboard", translationRu: "дашборд", definition: "a visual summary of key metrics", example: "The dashboard shows daily active users.", category: "analytics", difficulty: "B1" },
  { term: "endpoint", translationRu: "эндпоинт", definition: "a URL where an API accepts requests", example: "The endpoint returns JSON with user data.", category: "it", difficulty: "B1+" },
  { term: "train-test split", translationRu: "разделение на train/test", definition: "splitting data for training and evaluation", example: "We used an 80/20 train-test split.", category: "ml", difficulty: "B1+" },
  { term: "pull request", translationRu: "пул-реквест, запрос на слияние", definition: "a proposed code change for review", example: "Please review my pull request before merge.", category: "it", difficulty: "B1+" },
  { term: "bug fix", translationRu: "исправление бага", definition: "a change that corrects a software error", example: "We shipped a bug fix for the login crash.", category: "it", difficulty: "B1" },
  { term: "release notes", translationRu: "заметки о релизе", definition: "a summary of changes in a new version", example: "Check the release notes before upgrading.", category: "it", difficulty: "B1+" },
  { term: "unit test", translationRu: "юнит-тест", definition: "a test for a small piece of code", example: "Add a unit test for this helper function.", category: "it", difficulty: "B1+" },
  { term: "dataset", translationRu: "датасет, набор данных", definition: "a collection of data for analysis or training", example: "The dataset has missing values in three columns.", category: "analytics", difficulty: "B1" },
  { term: "baseline model", translationRu: "базовая модель", definition: "a simple model used as a comparison starting point", example: "Our baseline model already reaches 70% accuracy.", category: "ml", difficulty: "B1+" },
  { term: "false positive", translationRu: "ложное срабатывание", definition: "an incorrect positive prediction", example: "Too many false positives annoyed support agents.", category: "ml", difficulty: "B1+" },
  { term: "feature store", translationRu: "хранилище признаков", definition: "a system that stores reusable ML features", example: "We publish customer features to the feature store.", category: "ml", difficulty: "B2" },
  { term: "query", translationRu: "запрос (к БД)", definition: "a request for data from a database", example: "This query is slow on large tables.", category: "analytics", difficulty: "B1" },
  { term: "metric", translationRu: "метрика", definition: "a number used to measure performance", example: "Conversion rate is our main metric this week.", category: "analytics", difficulty: "B1" },
  { term: "retention", translationRu: "удержание пользователей", definition: "how many users keep coming back", example: "Weekly retention improved after onboarding changes.", category: "analytics", difficulty: "B1+" },
  { term: "API key", translationRu: "API-ключ", definition: "a secret token used to access an API", example: "Do not commit the API key to git.", category: "it", difficulty: "B1" },
  { term: "timeout", translationRu: "таймаут, превышение времени ожидания", definition: "when a request fails because it took too long", example: "The request failed with a timeout error.", category: "it", difficulty: "B1+" },
  { term: "caching", translationRu: "кэширование", definition: "storing results temporarily for faster reuse", example: "Caching reduced load on the database.", category: "it", difficulty: "B1+" },
  { term: "prompt", translationRu: "промпт, запрос к модели", definition: "the text instruction given to an AI model", example: "Rewrite the prompt to be more specific.", category: "ml", difficulty: "B1+" },
  { term: "fine-tuning", translationRu: "дообучение модели", definition: "further training a model on specialized data", example: "Fine-tuning improved answers for support tickets.", category: "ml", difficulty: "B2" },
  { term: "outlier", translationRu: "выброс", definition: "a data point far from the rest", example: "Remove outliers before fitting the model.", category: "analytics", difficulty: "B1+" },
  { term: "schema", translationRu: "схема данных", definition: "the structure of tables or fields", example: "We updated the schema after adding a new field.", category: "analytics", difficulty: "B1+" },
  { term: "CI/CD", translationRu: "CI/CD, непрерывная интеграция и доставка", definition: "automated build, test, and deploy pipeline", example: "CI/CD blocks merges when tests fail.", category: "it", difficulty: "B1+" },
  { term: "edge case", translationRu: "пограничный случай", definition: "an unusual input or situation at the limits of normal use", example: "We missed an edge case with empty orders.", category: "it", difficulty: "B2" },
  { term: "sanity check", translationRu: "быстрая проверка на адекватность", definition: "a quick test that results look reasonable", example: "Do a sanity check on the totals before sending the report.", category: "analytics", difficulty: "B2" },
  { term: "ship a feature", translationRu: "выкатить фичу", definition: "to release a new function to users", example: "We shipped the feature on Friday.", category: "it", difficulty: "B1+" },
  { term: "root cause", translationRu: "первопричина", definition: "the main reason a problem happened", example: "We still don't know the root cause of the outage.", category: "it", difficulty: "B2" },
  { term: "postmortem", translationRu: "разбор инцидента", definition: "a review after a failure to learn from it", example: "We wrote a postmortem after the data loss.", category: "it", difficulty: "B2" },
  { term: "technical debt", translationRu: "технический долг", definition: "extra work caused by quick, imperfect solutions", example: "This hack adds technical debt.", category: "it", difficulty: "B2" },
  { term: "backlog", translationRu: "бэклог, список задач", definition: "a list of work waiting to be done", example: "Add this request to the backlog.", category: "it", difficulty: "B1+" },
  { term: "flaky test", translationRu: "нестабильный тест", definition: "a test that sometimes passes and sometimes fails", example: "The build failed because of a flaky test.", category: "it", difficulty: "B2" },
  { term: "merge conflict", translationRu: "конфликт слияния", definition: "when two code changes overlap in git", example: "I had to resolve a merge conflict in the config.", category: "it", difficulty: "B1+" },
  { term: "deprecated", translationRu: "устаревший (не рекомендуется)", definition: "still available but planned to be removed", example: "This pandas method is deprecated.", category: "it", difficulty: "B2" },
  { term: "statistically significant", translationRu: "статистически значимый", definition: "unlikely to be caused by chance", example: "The uplift was not statistically significant.", category: "analytics", difficulty: "B2" },
  { term: "confidence interval", translationRu: "доверительный интервал", definition: "a range likely to contain the true value", example: "The confidence interval is quite wide.", category: "analytics", difficulty: "B2" },
  { term: "sample size", translationRu: "размер выборки", definition: "the number of observations in a study", example: "We need a bigger sample size to detect the effect.", category: "analytics", difficulty: "B1+" },
  { term: "skewed", translationRu: "смещённый, скошенный", definition: "not evenly distributed", example: "Revenue is heavily skewed by a few big clients.", category: "analytics", difficulty: "B2" },
  { term: "drill down", translationRu: "детализировать, углубиться в данные", definition: "to look at data in more detail", example: "Let's drill down into the drop by region.", category: "analytics", difficulty: "B2" },
  { term: "breakdown", translationRu: "разбивка", definition: "data split into parts or categories", example: "Can you send a breakdown by channel?", category: "analytics", difficulty: "B1+" },
  { term: "year-over-year", translationRu: "год к году", definition: "compared with the same period last year", example: "Sales grew 12% year-over-year.", category: "analytics", difficulty: "B1+" },
  { term: "actionable insight", translationRu: "практический вывод", definition: "a finding you can act on", example: "Stakeholders want actionable insights, not just charts.", category: "analytics", difficulty: "B2" },
  { term: "data leakage", translationRu: "утечка данных (в обучение)", definition: "when training data contains information from the target or future", example: "The high score was caused by data leakage.", category: "ml", difficulty: "B2" },
  { term: "class imbalance", translationRu: "дисбаланс классов", definition: "when one class is much rarer than others", example: "Fraud data has a strong class imbalance.", category: "ml", difficulty: "B2" },
  { term: "cross-validation", translationRu: "кросс-валидация", definition: "evaluating a model on several data splits", example: "We used five-fold cross-validation.", category: "ml", difficulty: "B2" },
  { term: "underfitting", translationRu: "недообучение", definition: "when a model is too simple to learn the pattern", example: "A linear model was underfitting the data.", category: "ml", difficulty: "B2" },
  { term: "model drift", translationRu: "дрейф модели", definition: "when model quality drops as data changes", example: "We monitor model drift every week.", category: "ml", difficulty: "B2" },
  { term: "ground truth", translationRu: "эталонная разметка, истинные значения", definition: "correct labels used to check predictions", example: "We compared predictions with the ground truth.", category: "ml", difficulty: "B2" },
  { term: "hallucination", translationRu: "галлюцинация (модели)", definition: "a confident but false answer from an AI model", example: "RAG reduces hallucinations in answers.", category: "ml", difficulty: "B2" },
  { term: "trade-off", translationRu: "компромисс", definition: "a balance between two things you cannot fully have", example: "There's a trade-off between speed and accuracy.", category: "ml", difficulty: "B2" },
  { term: "scope creep", translationRu: "расползание задачи", definition: "when a project keeps growing beyond its plan", example: "Watch out for scope creep in this sprint.", category: "it", difficulty: "B2" },
  { term: "heads-up", translationRu: "предупреждение заранее", definition: "a short warning about something coming", example: "Just a heads-up: the release moved to Monday.", category: "it", difficulty: "B1+" },
  { term: "follow up on", translationRu: "вернуться к вопросу, проконтролировать", definition: "to take further action on something discussed", example: "I'll follow up on this after the meeting.", category: "it", difficulty: "B1+" },
  { term: "loop in", translationRu: "подключить к обсуждению", definition: "to include someone in a conversation", example: "Let's loop in the data engineer.", category: "it", difficulty: "B2" },
];

export function getFallbackEverydayPack() {
  return FALLBACK_EVERYDAY;
}

export function getFallbackTechPack() {
  return FALLBACK_TECH;
}

export function fallbackVocabDrop(count = 20): EnglishVocabWord[] {
  const now = new Date().toISOString();
  const shuffle = <T,>(arr: T[]): T[] => shuffled(arr);
  const everyday = shuffle(FALLBACK_EVERYDAY).map((w) => ({
    ...w,
    id: uid("en"),
    createdAt: now,
  }));
  const tech = shuffle(FALLBACK_TECH).map((w) => ({
    ...w,
    id: uid("en"),
    createdAt: now,
  }));
  const { everydayTarget, techTarget } = categoryMixTargets(count);
  return [...everyday.slice(0, everydayTarget), ...tech.slice(0, techTarget)].slice(0, count);
}

export function aiWordToDomain(
  w: {
    term: string;
    translationRu: string;
    definition: string;
    example: string;
    category: EnglishCategory;
    difficulty: EnglishDifficulty;
  }
): EnglishVocabWord {
  return {
    id: uid("en"),
    ...w,
    createdAt: new Date().toISOString(),
  };
}
