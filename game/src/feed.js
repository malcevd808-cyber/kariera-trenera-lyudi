'use strict';
// ---------- the feed: what has happened in the game, told by clubs, leagues and made-up papers ----------
// G.feed keeps not more than FDX posts: { id, d, a, k, t, p, c, s, f, x, l, n }
//   a: author, c12 a club, lENG1 a competition, m3 a paper; k: reason; t: ready text; p: player; c: clubs;
//   s: score; f: match; x: eleven players of the round; l: likes; n: comments
// The feed only watches: it never changes the game. A new reason gets lines in FDT and a check in tests/feed.py
const FDX = 80;
const FDM = [
  { n: 'Спорт-Вечер', i: 'СВ', c: '#B3261E' },
  { n: 'Одиннадцать', i: '11', c: '#2F6BFF' },
  { n: 'Гол и точка', i: 'ГТ', c: '#0E8A5F' },
  { n: 'Трансферный час', i: 'ТЧ', c: '#C77800' },
  { n: 'Финальный свисток', i: 'ФС', c: '#6B4BD6' },
  { n: 'Голос трибун', i: 'ГО', c: '#A8285F' },
];
// lines for every reason. {c} our side of the story, {o} the other one, {s} score, {p} player, the rest is named at fdAdd
const FDT = {
  win: [
    'Три очка наши! «{c}» – «{o}» {s}.',
    'Победа! {s} в матче с «{o}». Спасибо трибунам.',
    '{s}. Работаем дальше.',
    'Финальный свисток, и мы победили: «{o}» обыгран {s}.',
    'Есть победа над «{o}»! Счёт {s}.',
    'Хороший вечер для клуба. «{o}», {s}.',
    'Дело сделано: {s} против «{o}».',
    'Команда забирает матч с «{o}». Итог {s}.',
    '«{o}» был сильным соперником, но победа у нас: {s}.',
    'Характер, бег и победа {s}. Матч с «{o}» в нашу пользу.',
    'Кто смотрел, тот улыбается. «{c}» – «{o}» {s}.',
    'Ещё одна победа в копилку: {s}, соперник «{o}».',
    'Делимся хорошим: «{o}» побеждён, {s}.',
    'Раздевалка поёт. {s} с «{o}».',
  ],
  winbig: [
    'Разгром! «{o}» получает {s}.',
    '{s}! Вот так и надо играть.',
    'Праздник футбола: «{c}» – «{o}» {s}.',
    'Такой счёт хочется показать ещё раз: {s}.',
    '«{o}» запомнит этот матч. {s}.',
    'Мяч за мячом: {s} против «{o}».',
    'Ни одного вопроса по игре. {s} с «{o}».',
    'Табло не сломалось, счёт правда {s}. Соперник «{o}».',
  ],
  winlate: [
    'Победный гол на {m}-й минуте! {p} приносит очки в матче с «{o}».',
    '{m}-я минута, {p}, победа! «{o}» обыгран {s}.',
    'Верили до конца. {p} забивает на {m}-й, итог {s}.',
    'Сердце ещё стучит: {p} решил матч с «{o}» на {m}-й минуте.',
    'Кто ушёл раньше, тот пропустил гол {p}. {m}-я минута, {s}.',
    'Концовка для кино. {p}, {m}-я минута, «{o}» повержен.',
  ],
  draw: [
    'Ничья с «{o}», {s}. Очко в копилку.',
    '{s}. Поделили очки с «{o}».',
    'Равный матч и равный счёт: {s} с «{o}».',
    'Сегодня без победителя. «{c}» – «{o}» {s}.',
    'Хотелось большего, но {s} с «{o}».',
    'Ничья {s}. Разберём и пойдём дальше.',
    '«{o}» не уступил, мы тоже. {s}.',
    'Одно очко после матча с «{o}». Счёт {s}.',
    'Бились до конца, итог {s}. Соперник «{o}».',
  ],
  loss: [
    'Поражение от «{o}», {s}. Поднимемся.',
    'Не наш день. {s} в матче с «{o}».',
    '{s}. Извините за этот результат.',
    'Уступили «{o}». Счёт {s}, выводы сделаем.',
    'Тяжёлый вечер: «{o}» сильнее, {s}.',
    'Очки остались у «{o}». {s}.',
    'Проиграли, но голову не опускаем. {s}.',
    'Спасибо, что поддерживали до конца. «{c}» – «{o}» {s}.',
    'Матч с «{o}» не сложился. Итог {s}.',
    'Больно, но сезон продолжается. {s} с «{o}».',
  ],
  lossbig: [
    'Разгром, и слов мало. «{o}», {s}.',
    'Такое нельзя повторять. {s} с «{o}».',
    'Крупное поражение от «{o}»: {s}. Будем работать.',
    '{s}. Трибуны заслужили лучшего.',
    '«{o}» был сильнее во всём. {s}.',
    'Чёрный день: {s} против «{o}».',
    'Смотреть на табло тяжело. {s}, «{o}».',
  ],
  hat: [
    'Хет-трик! {p} забивает три и забирает мяч домой.',
    'Три гола, один герой: {p}.',
    '{p} сделал хет-трик в матче с «{o}».',
    'Мяч с автографами уже у {p}. Хет-трик!',
    'Раз, два, три. {p}, это был твой вечер.',
    '{p} и три гола. «{o}» ничего не смог поделать.',
    'Хет-трик от {p}. Просим мяч и аплодисменты.',
    'Запишите дату: {p} забил трижды.',
  ],
  streak: [
    'Побед подряд: {n}. «{c}» не остановить.',
    '«{c}» набрал ход: {n} {nw} подряд.',
    'Серия растёт. {n} {nw} подряд у «{c}».',
    'Кто прервёт «{c}»? Уже {n} {nw} подряд.',
    'Форма недели: «{c}», {n} {nw} подряд.',
    '{n} {nw} подряд. В «{c}» нашли свой футбол.',
    'Соперники «{c}» меняются, итог один: {n} {nw} подряд.',
  ],
  dry: [
    '«{c}» не может победить {n} {nm} подряд.',
    'Кризис? У «{c}» {n} {nm} без побед.',
    '{n} {nm} без победы. В «{c}» нужен толчок.',
    'Трибуны «{c}» ждут победы уже {n} {nm}.',
    'Серия, которой никто не рад: {n} {nm} без побед у «{c}».',
    'Что происходит с «{c}»? {n} {nm} подряд без трёх очков.',
    '«{c}» забыл вкус победы: {n} {nm}.',
  ],
  inj: [
    'Плохая новость: {p} травмирован. Диагноз: {x}.',
    '{p} выбыл. {x}, ждём примерно до {u}.',
    'Держись, {p}! Врачи сообщили: {x}.',
    '{p} пропустит ближайшие матчи. Причина: {x}.',
    'Медицинский штаб: {p}, {x}. Возвращение около {u}.',
    'Скорейшего выздоровления, {p}. Диагноз: {x}.',
    'Без {p} до {u}. Диагноз: {x}.',
  ],
  rum: [
    'По нашим данным, «{o}» готовит предложение по {ps}: {p}.',
    '«{o}» хочет видеть у себя {ps}. Имя: {p}.',
    'Слух дня: {p} и «{o}». Первое предложение уже сделано.',
    'Телефон в «{c}» не молчит. «{o}» спрашивает, сколько стоит {p}.',
    '{p} на радаре «{o}». Разговор клубов начался.',
    'Источник в «{o}»: клуб всерьёз взялся за {ps} «{c}». Это {p}.',
    '«{c}» получил письмо от «{o}». Речь об одном человеке: {p}.',
  ],
  look: [
    '«{c}» присматривается к игроку «{o}». Это {p}.',
    'Скауты «{c}» следят за {ps} «{o}». Имя: {p}.',
    '{p} в списке желаний «{c}». Пока только интерес.',
    'Говорят, «{c}» не против купить {ps}. Кандидат: {p}, «{o}».',
    'Кто усилит «{c}»? Среди имён есть {p}.',
    '{p} нравится «{c}». Переговоров пока нет.',
  ],
  buy: [
    'Добро пожаловать, {p}! Прежний клуб: «{o}».',
    '{p} теперь наш. Номер {no}.',
    'Подпись стоит. {p} – игрок «{c}».',
    'Новичок: {p}, {pf}. Прошлый клуб «{o}».',
    '{p} переходит в «{c}». Увидимся на стадионе!',
    'Шарф, футболка, улыбка. {p} с нами.',
    'Знакомьтесь: {p}, номер {no}.',
    'Официально: {p} в «{c}».',
  ],
  sell: [
    'Спасибо, {p}! Удачи в «{o}».',
    '{p} продолжит карьеру в «{o}».',
    'Официально: {p} покидает «{c}» и переходит в «{o}».',
    'До встречи, {p}. Новый клуб – «{o}».',
    'Мы договорились с «{o}». {p} уходит.',
    '{p}, двери этого клуба для тебя открыты. Успехов в «{o}»!',
    'Одна глава закрыта: {p} теперь игрок «{o}».',
  ],
  lnin: [
    '{p} приходит в аренду из «{o}».',
    'Аренда до конца сезона: {p}, «{o}».',
    'Новое лицо в команде. {p}, аренда, «{o}».',
    '«{o}» отпустил к нам {ps}. Встречайте: {p}.',
    '{p} доиграет сезон в «{c}».',
    'До 30 июня с нами: {p}.',
  ],
  lnout: [
    '{p} отправляется в аренду в «{o}».',
    'Практика прежде всего: {p} доиграет сезон в «{o}».',
    '{p} до лета в «{o}». Следим и болеем.',
    'Удачной аренды, {p}! «{o}» ждёт.',
    'Летом вернётся, а пока «{o}». {p}, вперёд!',
    'Договорились об аренде: {p}, «{o}».',
  ],
  trn: [
    '{p}: из «{o}» в «{c}». Сумма {v}.',
    'Переход состоялся. {p} – игрок «{c}», цена {v}.',
    '«{c}» платит {v}. Новичок: {p}.',
    'Громкая сделка: {p}, «{o}» – «{c}», {v}.',
    '{v} за игрока. «{c}» забирает у «{o}» {ps}: {p}.',
    'Рынок не спит: {p} меняет «{o}» на «{c}» за {v}.',
    '«{o}» продаёт, «{c}» покупает. {p}, {v}.',
    'Подтверждено: {p} в «{c}» за {v}.',
    'Ещё один ход «{c}» на рынке: {p}, {v}.',
  ],
  trf: [
    '{p} достался «{c}» бесплатно.',
    'Свободный агент нашёл клуб: {p}, «{c}».',
    '«{c}» подписал {ps} без платы за переход. Это {p}.',
    'Ноль за игрока уровня {r}. {p} в «{c}».',
    'Удачный ход «{c}»: {p} пришёл без платы.',
    '{p} выбрал «{c}». За переход никто не платил.',
  ],
  ctr: [
    '{p} остаётся! Новый контракт до {y} года.',
    'Подписано: {p} с «{c}» до {y} года.',
    'Хорошая новость дня: {p} продлил контракт.',
    '{p} никуда не уходит. До {y} года вместе.',
    'Ещё несколько лет в наших цветах: {p}, {y}.',
    'Доверие взаимно. {p} подписал новый договор.',
    'Контракт {p}: до {y} года. Чернила высохли.',
  ],
  deb: [
    'Дебют! {p}, воспитанник клуба, впервые вышел за основу.',
    'Первый матч в карьере за «{c}»: {p}.',
    'Из академии на большое поле. {p}, поздравляем!',
    '{p}, {a}. Запомните этот день.',
    'Мама снимала на телефон. {p} дебютировал за «{c}».',
    'Академия работает: {p} сыграл за первую команду.',
    'Шаг, о котором мечтают все мальчишки. Дебют: {p}.',
  ],
  pom: [
    'Игрок месяца: {p}, «{c}». Матчей {m}, голов {g}, передач {ps2}.',
    '{mn}: лучшим признан {p}.',
    'Награда месяца уходит в «{c}». {p}, поздравляем!',
    '{p} – игрок месяца. Средняя оценка {rt}.',
    'Голоса посчитаны. {mn}, {p}, «{c}».',
    'Лучший игрок лиги за месяц: {p}.',
    '{p} забирает приз. {g} {gw} за месяц и оценка {rt}.',
  ],
  tom: [
    'Тренер месяца: {t}, «{c}».',
    '{t} признан лучшим тренером месяца.',
    '{mn} удался «{c}». Приз получает {t}.',
    'Лучшая работа на скамейке: {t}, очков {n}.',
    'Лига наградила тренера. Это {t}.',
    '{n} {pw} за месяц. {t}, приз ваш.',
  ],
  tow: [
    'Команда {n}-го тура. Согласны с выбором?',
    'Одиннадцать лучших {n}-го тура.',
    '{n}-й тур позади. Вот его герои.',
    'Сборная {n}-го тура. Кого мы забыли?',
    'Тур {n}: лучшие на своих местах.',
    'Итоги {n}-го тура в одной картинке.',
    'Оценки подсчитаны. Команда {n}-го тура.',
  ],
  top: [
    'Новый лидер: «{c}», {n} {pw}.',
    '«{c}» выходит на первое место. Очков {n}.',
    'Смена на вершине. Впереди «{c}».',
    'Первая строчка таблицы теперь у «{c}».',
    '«{c}» обходит всех: {n} {pw} и первое место.',
    'После этого тура лидирует «{c}».',
    'Гонка продолжается, а впереди «{c}». Очков {n}.',
  ],
  topme: [
    'Первое место! {n} {pw} и вид сверху.',
    'Мы лидеры. Спокойно, работаем.',
    'Сделайте снимок таблицы. «{c}» первый!',
    'Доброе утро с первого места.',
    'Наверху приятно. «{c}», {n} {pw}.',
    'Лидеры сезона на сегодня: мы.',
  ],
  sack: [
    '«{c}» расстался с тренером. {t} покидает клуб.',
    'Терпение кончилось. {t} больше не тренер «{c}».',
    'Официально: {t} уволен из «{c}».',
    '«{c}» ищет нового тренера. {t} уходит.',
    'Отставка в «{c}». {t} собирает вещи.',
    'Результаты сделали своё дело: {t} уволен.',
    '{t} и «{c}» больше не вместе.',
  ],
  hire: [
    '«{c}» нашёл тренера. Это {t}.',
    '{t} возглавил «{c}». Схема {x}.',
    'Новое имя на скамейке «{c}»: {t}.',
    'С сегодняшнего дня «{c}» тренирует {t}.',
    '{t} принимает «{c}». Работы много.',
    'Назначение дня: {t}, «{c}».',
  ],
  lie: [
    'Обещание тренера «{c}» не выполнено: {x}.',
    'Слова остались словами. {x}: не сбылось.',
    'Мы записывали. Тренер «{c}» обещал: {x}. Не вышло.',
    'Блокнот журналиста помнит всё. Обещание было: {x}.',
    'Доверяй, но проверяй. «{c}», обещание сорвано: {x}.',
    'Тренеру «{c}» придётся объясниться. Обещал: {x}.',
  ],
  kept: [
    'Тренер «{c}» сдержал слово: {x}.',
    'Сказал и сделал. {x}: выполнено.',
    'Обещание выполнено: {x}. Уважаем.',
    'Редкий случай, когда слова не разошлись с делом. {x}.',
    'Тренер «{c}» отвечает за свои слова: {x}.',
    'Записали обещание, сверили, сошлось: {x}.',
  ],
  press: [
    'После пресс-конференции «{c}»: {x}.',
    'Тренер «{c}» дал журналистам заголовок: {x}.',
    'Главное с пресс-конференции: {x}.',
    'Пресс-зал не скучал. {x}.',
    'Цитировать будут долго. {x}.',
    'Заголовок дня пришёл из «{c}»: {x}.',
  ],
  cup: [
    'Трофей наш! {k}!',
    '{k}: победитель «{c}». Мы это сделали!',
    'Чемпионы! {k} едет домой.',
    'Полку пора расширять. {k} наш.',
    'Спасибо каждому, кто верил. {k}!',
    'История пишется сегодня: «{c}», {k}.',
    'Салют, слёзы, кубок. {k}!',
  ],
  cupo: [
    '«{c}» выигрывает турнир «{k}».',
    '{k}: трофей забирает «{c}».',
    'Победитель турнира «{k}»: «{c}».',
    'Кубок поднял «{c}». Турнир: {k}.',
    '{k} завершён. Чемпион – «{c}».',
    '«{c}» празднует. {k} покорён.',
  ],
  rec: [
    'Рекорд! {x}.',
    'Такого у этого тренера ещё не было: {x}.',
    'Страница в истории: {x}.',
    'Обновили личный рекорд. {x}.',
    'Запишите в книгу клуба: {x}.',
    'Новая вершина: {x}.',
  ],
  next: [
    'Завтра матч. «{c}» – «{o}», {k}.',
    '«{o}» уже завтра. Готовы?',
    'Один день до игры с «{o}». {k}.',
    'Завтра на поле: «{c}» против «{o}».',
    'Проверяем шарфы. Завтра «{o}».',
    'Выспитесь как следует. Завтра играем с «{o}».',
    'Завтра все дороги ведут на матч «{c}» – «{o}».',
    'Последняя тренировка позади, впереди «{o}».',
  ],
  derby: [
    'Завтра дерби. «{o}». Больше ничего объяснять не надо.',
    'Есть матчи, а есть этот. Завтра «{c}» – «{o}».',
    'Город не уснёт. Завтра дерби с «{o}».',
    'Завтра играем с «{o}». Не за очки, за гордость.',
    'Дерби завтра. Соседям пора волноваться.',
    '«{c}» – «{o}». Завтра. Приходите рано, пойте громко.',
  ],
  goals: [
    '{n} {gw} в сезоне! {p} не сбавляет.',
    'Круглая цифра: {p}, {n} {gw} за сезон.',
    '{p} забил {n}-й гол в сезоне.',
    'Счёт голам {p}: уже {n}.',
    '{n} {gw}. {p} в отличной форме.',
    'Номер {n} в списке голов. Автор {p}.',
  ],
  ups: [
    'Сенсация! «{c}» обыгрывает «{o}» {s}.',
    'Никто не ждал: «{c}» – «{o}» {s}.',
    '«{o}» споткнулся о «{c}». Счёт {s}.',
    'Фаворит упал. «{c}» побеждает «{o}» {s}.',
    'Сюрприз дня: {s} в пользу «{c}», соперник «{o}».',
    'Прогнозы можно выбросить. «{c}» – «{o}» {s}.',
    'Маленькое чудо: «{c}» побил «{o}», {s}.',
    '«{c}» заставил «{o}» краснеть. {s}.',
  ],
  ret: [
    '{p} завершил карьеру. Спасибо за футбол!',
    'Бутсы на гвоздь: {p} уходит.',
    'Конец эпохи. {p} больше не играет.',
    '{p}, {a}. Последний матч позади.',
    'Аплодисменты стоя: {p} закончил карьеру.',
    'Мы запомним его игру. {p} уходит из футбола.',
  ],
  gb: [
    '«Золотой мяч» получает {p}, «{c}».',
    'Лучший игрок мира: {p}.',
    '{p} и «Золотой мяч». Заслуженно?',
    'Конверт открыт. Победитель: {p}.',
    'Мяч нашёл хозяина: {p}, «{c}».',
    'Весь зал встал. {p} – лучший в мире.',
  ],
  open: [
    'Новый сезон начинается. «{c}», вперёд!',
    'Сборы открыты. Всем удачи в новом сезоне.',
    'Лето, газон, мячи. «{c}» снова в деле.',
    'Первая тренировка сезона позади. Скучали?',
    'Чистая таблица и большие планы. Поехали!',
    'Сезон {y}. Шарфы достали?',
  ],
};
// how loud a reason is, its picture and what the fans think: + glad, - sad, 0 neutral, ? doubt
const FDK = {
  win: [6, 'pobeda', '+'],
  winbig: [9, 'pobeda', '+'],
  winlate: [9, 'gol', '+'],
  draw: [5, 'nichya', '0'],
  loss: [6, 'porazhenie', '-'],
  lossbig: [8, 'porazhenie', '-'],
  hat: [9, 'hettrik', '+'],
  streak: [6, 'pobeda', '+'],
  dry: [6, 'porazhenie', '-'],
  inj: [6, 'travma', '-'],
  rum: [7, 'sluh', '?'],
  look: [4, 'sluh', '?'],
  buy: [10, 'kontrakt', '+'],
  sell: [9, 'perehod', '-'],
  lnin: [7, 'arenda', '0'],
  lnout: [5, 'arenda', '0'],
  trn: [5, 'perehod', '0'],
  trf: [4, 'perehod', '0'],
  ctr: [6, 'kontrakt', '+'],
  deb: [8, 'debyut', '+'],
  pom: [7, 'gol', '0'],
  tom: [6, 'pobeda', '0'],
  tow: [5, 'bolelshiki', '0'],
  top: [5, 'pobeda', '0'],
  topme: [8, 'pobeda', '+'],
  sack: [5, 'uvolnenie', '0'],
  hire: [4, 'pressa', '0'],
  lie: [7, 'pressa', '-'],
  kept: [6, 'pressa', '+'],
  press: [4, 'pressa', '?'],
  cup: [12, 'trofey', '+'],
  cupo: [7, 'trofey', '0'],
  rec: [6, 'pobeda', '+'],
  next: [3, 'bolelshiki', '0'],
  derby: [8, 'derbi', '0'],
  goals: [6, 'gol', '+'],
  ups: [5, 'porazhenie', '0'],
  ret: [4, 'nichya', '0'],
  gb: [10, 'trofey', '0'],
  open: [6, 'trenirovka', '+'],
};
// comments of the fans under a post
const FDC = {
  '+': [
    'Вот за это я и люблю эту команду!',
    'Лучший день недели.',
    'Пересматриваю уже третий раз.',
    'Только вперёд!',
    'Так держать, парни.',
    'Сосед перестал со мной здороваться. Оно того стоит.',
    'Гордимся!',
    'Билет на следующий матч уже куплен.',
    'Сын не снимает футболку второй день.',
    'Мурашки.',
    'Кто сомневался? Я нет. Почти.',
    'Заслужили каждым метром.',
    'Верните мне голос, я его сорвал.',
    'Вот бы так каждую неделю.',
  ],
  '-': [
    'Обидно. Но мы всё равно рядом.',
    'Надо что-то менять.',
    'Я ожидал другого.',
    'Поддерживаем и в такие дни.',
    'Больно смотреть.',
    'Кто-нибудь это объяснит?',
    'Голову выше, сезон длинный.',
    'Не лучшая новость к ужину.',
    'Терпение не бесконечное.',
    'Выключил телефон, включил обратно. Не изменилось.',
    'Бывало и хуже. Кажется.',
    'Верим, но нервничаем.',
    'Завтра будет новый день.',
  ],
  0: [
    'Интересно, что будет дальше.',
    'Спорно, но посмотрим.',
    'Записал.',
    'Ожидаемо.',
    'Кто-нибудь удивлён?',
    'Неплохо, неплохо.',
    'Моё мнение никто не спрашивал, но я за.',
    'Обсудим вечером в пабе.',
    'Футбол, он такой.',
    'Лишь бы не в ущерб нашей команде.',
    'Проголосовал бы иначе.',
    'Новость на пять минут, спор на неделю.',
    'Принято.',
  ],
  '?': [
    'Источник, как всегда, надёжный?',
    'Поверю, когда увижу.',
    'Дыма без огня не бывает.',
    'Опять слухи. Дайте доесть.',
    'Если правда, я не готов.',
    'Каждую неделю одно и то же.',
    'Интересно, кто это рассказал.',
    'Сохраню пост, проверю через месяц.',
    'Не верю ни слову. Обновляю страницу.',
    'Главное, чтобы команда не отвлекалась.',
    'Кто-то явно любит внимание.',
    'Ждём официального сообщения.',
  ],
};
// ---------- writing ----------
const FDP = {
  GK: 'вратаря',
  RB: 'защитника',
  CB: 'защитника',
  LB: 'защитника',
  DM: 'полузащитника',
  CM: 'полузащитника',
  AM: 'полузащитника',
  RW: 'вингера',
  LW: 'вингера',
  ST: 'нападающего',
};
let FDD = [];
const fdPl = (n, a, b, c) => plural(n, a, b, c);
// k: reason, a: author, v: words for the text, o: {p, c, s, f, x} what is shown, w: more or less important than usual
function fdAdd(k, a, v, o = {}, w = 0) {
  if (!G || MUTE) return;
  if (FDD.g !== G) (FDD = []).g = G;
  if (FDD.some(x => x.k === k && x.o.p === o.p && (x.o.c || [])[0] === (o.c || [])[0])) return;
  FDD.push({ k, a, v, o, w: FDK[k][0] + w + Math.random() * 0.5, d: G.d });
}
const fdClub = c => 'c' + (typeof c === 'object' ? c.i : c),
  // a paper is chosen by the reason, so that the hour of transfers does not write about injuries
  fdPap = (k, s = '') =>
    'm' + ({ rum: 3, look: 3, trn: 3, trf: 3 }[k] ?? [0, 1, 2, 4, 5][hash(k + s + G.d) % 5]);
// the line that was used least of all in this season
function fdText(k, v) {
  if (G.fdy !== G.y) {
    G.fdy = G.y;
    G.fdn = {};
  }
  const N = (G.fdn = G.fdn || {}),
    T = FDT[k],
    fit = shuffle(T.map((_, i) => i)).filter(i =>
      (T[i].match(/\{(\w+)\}/g) || []).every(x => v[x.slice(1, -1)] != null && v[x.slice(1, -1)] !== '')
    ),
    i = fit.sort((a, b) => (N[k + a] || 0) - (N[k + b] || 0))[0];
  if (i === undefined) return '';
  N[k + i] = (N[k + i] || 0) + 1;
  return T[i].replace(/\{(\w+)\}/g, (_, x) => v[x]);
}
// writes down what the day has brought: not more than four posts, the loudest one on top
function fdFlush() {
  if (!G || !FDD.length) return;
  const L = FDD.g === G ? FDD : [];
  (FDD = []).g = G;
  G.feed = G.feed || [];
  const own = L.filter(x => (x.o.c || []).includes(G.u.club) || x.w > 9),
    oth = L.filter(x => !own.includes(x)).sort((a, b) => b.w - a.w);
  for (const x of [
    ...own.sort((a, b) => b.w - a.w).slice(0, 4),
    ...oth.slice(0, Math.max(1, 3 - own.length)),
  ].sort((a, b) => a.w - b.w)) {
    const t = fdText(x.k, x.v);
    if (!t) continue;
    const c = x.a[0] === 'c' ? C(+x.a.slice(1)) : (x.o.c && C(x.o.c[0])) || uc(),
      l =
        Math.pow(10, interp([50, 60, 70, 80, 88, 94], [1.9, 2.4, 3.1, 3.9, 4.6, 5.1], c.r)) *
        (0.35 + x.w * 0.11) *
        (0.7 + Math.random() * 0.7) *
        (x.a[0] === 'c' ? 1 : 0.55);
    G.feed.unshift({
      id: (G.fdi = (G.fdi || 0) + 1),
      d: x.d,
      a: x.a,
      k: x.k,
      t,
      ...x.o,
      l: Math.round(l),
      n: Math.max(3, Math.round(l * (0.012 + Math.random() * 0.03))),
    });
  }
  if (G.feed.length > FDX) G.feed.length = FDX;
}

// ---------- what gets into the feed ----------
// a match of ours, of our league and of Europe
function fdMatch(f, r) {
  const u = G.u.club;
  if (isFr(f.k)) return;
  const mine = f.h === u || f.a === u;
  if (!mine && f.k !== uc().lg) return;
  const w = mine ? (f.h === u ? 0 : 1) : r.s[0] >= r.s[1] ? 0 : 1,
    c = w ? f.a : f.h,
    o = w ? f.h : f.a,
    a = r.s[w],
    b = r.s[1 - w],
    pen = r.p && a === b,
    v = { c: cn(c), o: cn(o), s: `${a}:${b}` },
    x = { c: [f.h, f.a], s: r.s.join(':'), f: f.id };
  if (!mine) {
    if (a > b && C(o).r - C(c).r >= 7) fdAdd('ups', fdPap('ups', c), v, x);
    return;
  }
  const G3 = {};
  for (const e of r.ev)
    if (e.t === 'g' && !e.og && e.i === w && P(e.p) && P(e.p).c === u) G3[e.p] = (G3[e.p] || 0) + 1;
  const h3 = Object.keys(G3).find(i => G3[i] > 2);
  // the goal after which the other side could not catch up any more
  const own = r.ev.filter(e => e.t === 'g' && (e.og ? 1 - e.i : e.i) === w).sort((p, q) => p.m - q.m),
    last = own[b];
  if (!pen) {
    if (a > b) {
      if (own.length === a && last && last.m >= 85 && a - b === 1 && !last.og && P(last.p))
        fdAdd('winlate', fdClub(u), { ...v, p: pn(P(last.p)), m: last.m }, { ...x, p: last.p });
      else fdAdd(a - b >= 3 ? 'winbig' : 'win', fdClub(u), v, x);
    } else fdAdd(a === b ? 'draw' : b - a >= 3 ? 'lossbig' : 'loss', fdClub(u), v, x);
  }
  if (h3) fdAdd('hat', fdClub(u), { ...v, p: pn(P(+h3)) }, { p: +h3, c: [u], f: f.id });
  for (const i in G3) {
    const p = P(+i),
      n = p.s[1];
    for (const m of [10, 15, 20, 25, 30, 35, 40, 50])
      if (n >= m && n - G3[i] < m)
        fdAdd(
          'goals',
          fdClub(u),
          { p: pn(p), n: m, gw: fdPl(m, 'гол', 'гола', 'голов') },
          { p: p.id, c: [u] }
        );
  }
  for (const id of r.xi[w].concat(r.sub[w].map(s => s.in))) {
    const p = id != null && P(id);
    if (p && p.ac && p.s[0] === 1 && !p.h.some(q => q.c === u && q.s && q.s[0]))
      fdAdd(
        'deb',
        fdClub(u),
        { p: pn(p), c: cn(u), a: `${ageOf(p, G.d)} ${fdPl(ageOf(p, G.d), 'год', 'года', 'лет')}` },
        { p: p.id, c: [u] }
      );
  }
  // how long the run is
  const R = G.u.rc || {};
  if (R.cw >= 4)
    fdAdd(
      'streak',
      fdPap('streak'),
      { c: cn(u), n: R.cw, nw: fdPl(R.cw, 'победа', 'победы', 'побед') },
      { c: [u] },
      R.cw % 2 ? -3 : 0
    );
  let n = 0;
  for (const q of cFx(u)
    .filter(q => q.s && !isFr(q.k) && q.d <= G.d)
    .sort((p, q) => q.d - p.d)) {
    const i = q.h === u ? 0 : 1;
    if (q.s[i] > q.s[1 - i] || (q.p && q.s[0] === q.s[1])) break;
    n++;
  }
  if (n >= 4)
    fdAdd(
      'dry',
      fdPap('dry'),
      { c: cn(u), n, nm: fdPl(n, 'матч', 'матча', 'матчей') },
      { c: [u] },
      n % 2 ? -3 : 0
    );
}
// after a round of our league: the eleven and the top of the table
function fdRound(k, day) {
  const F = fxOn(day).filter(f => f.k === k && typeof f.r === 'number');
  if (!F.length || F.some(f => !f.s)) return;
  const tw = G.tw && G.tw[k];
  if (
    tw &&
    tw.l.length > 40 &&
    G.fdr !== k + G.y + ':' + tw.r &&
    !G.fx.some(f => f.k === k && f.r === tw.r && !f.s)
  ) {
    G.fdr = k + G.y + ':' + tw.r;
    const X = twXI(tw);
    if (X.filter(Boolean).length === 11)
      fdAdd('tow', 'l' + k, { n: tw.r + 1 }, { x: X.map(z => z[0]), k0: k });
  }
  const t = table(k),
    c = t[0].c;
  if (t[0].p >= 3) {
    if (G.fdl && G.fdl.k === k && G.fdl.y === G.y && G.fdl.c !== c) {
      const v = { c: cn(c), n: t[0].pts, pw: fdPl(t[0].pts, 'очко', 'очка', 'очков') };
      if (c === G.u.club) fdAdd('topme', fdClub(c), v, { c: [c] });
      else fdAdd('top', 'l' + k, v, { c: [c] });
    }
    G.fdl = { k, y: G.y, c };
  }
}
// the best eleven of the round: [player, mark, position, club] by places of TOW
function twXI(t) {
  const used = new Set(),
    G_ = p => PG[p];
  return TOW.map(([pos]) => {
    const L = t.l.filter(x => !used.has(x[0]) && P(x[0])).sort((a, b) => b[1] - a[1]),
      z = L.find(x => x[2] === pos) || L.find(x => G_(x[2]) === G_(pos));
    if (z) used.add(z[0]);
    return z || null;
  });
}
// a move of a player between clubs
function fdMove(p, fr, to, fee, loan) {
  const u = G.u.club,
    v = {
      p: pn(p),
      c: cn(to),
      o: fr != null ? cn(fr) : '',
      ps: FDP[p.pos[0]],
      pf: PF[p.pos[0]].toLowerCase(),
      no: p.no,
      v: money(fee || 0),
      r: p.o,
    };
  if (to === u) fdAdd(loan ? 'lnin' : 'buy', fdClub(u), v, { p: p.id, c: [u, fr].filter(x => x != null) });
  else if (fr === u)
    fdAdd(loan ? 'lnout' : 'sell', fdClub(u), { ...v, c: cn(u), o: cn(to) }, { p: p.id, c: [u, to] });
  else if (loan) return;
  else if (fee >= 3e7 || (fee >= 1.2e7 && C(to).lg === uc().lg))
    fdAdd('trn', fdPap('trn'), v, { p: p.id, c: [to, fr].filter(x => x != null) }, Math.min(4, fee / 3e7));
  else if (!fee && p.o >= 80 && winOpen(G.d))
    fdAdd('trf', fdPap('trf'), v, { p: p.id, c: [to] }, (p.o - 80) / 3);
}
{
  const ar = applyResult;
  applyResult = (f, r) => {
    ar(f, r);
    if (!MUTE) fdMatch(f, r);
  };
  const mv = movePl;
  movePl = (p, to, fee, o = {}) => {
    const fr = p.c;
    mv(p, to, fee, o);
    if (!MUTE && G) fdMove(p, fr, to, fee, o.loan);
  };
  const tr = onTrophy;
  onTrophy = (k, c) => {
    tr(k, c);
    if (MUTE || c == null) return;
    if (c === G.u.club) fdAdd('cup', fdClub(c), { c: cn(c), k: kName(k) }, { c: [c], k0: k });
    else if (EUR[k] || k === 'CUP_' + LG[uc().lg]?.c || k === uc().lg)
      fdAdd('cupo', LG[k] || EUR[k] ? 'l' + k : fdPap('cupo'), { c: cn(c), k: kName(k) }, { c: [c], k0: k });
  };
  const sk = mgSack;
  mgSack = (c, q) => {
    const t = c.mg && mgN(c);
    sk(c, q);
    if (t && !q && !MUTE && (c.lg === uc().lg || c.r >= 81))
      fdAdd('sack', fdPap('sack', c.i), { c: cn(c), t }, { c: [c.i] });
  };
  const hr = mgHire;
  mgHire = c => {
    hr(c);
    if (!MUTE && c.mg && (c.lg === uc().lg || c.r >= 81))
      fdAdd('hire', fdPap('hire', c.i), { c: cn(c), t: mgN(c), x: c.mg.f }, { c: [c.i] });
  };
  const aw = awMonth;
  awMonth = () => {
    const n = (G.aw || [])[0];
    aw();
    const a = (G.aw || [])[0];
    if (!a || a === n || MUTE) return;
    const p = P(a.p.p),
      mn = MONN[mo(a.d) - 1];
    if (p)
      fdAdd(
        'pom',
        'l' + a.k,
        {
          p: pn(p),
          c: cn(a.p.c),
          m: a.p.m,
          g: a.p.g,
          ps2: a.p.a,
          gw: fdPl(a.p.g, 'гол', 'гола', 'голов'),
          mn,
          rt: String(a.p.r).replace('.', ','),
        },
        { p: p.id, c: [a.p.c] }
      );
    if (a.t.c === G.u.club)
      fdAdd(
        'tom',
        'l' + a.k,
        { t: G.u.nm, c: cn(a.t.c), mn, n: a.t.pts, pw: fdPl(a.t.pts, 'очко', 'очка', 'очков') },
        { c: [a.t.c] }
      );
  };
  const rc = recUser;
  recUser = (f, r, gd) => {
    const R = { ...(G.u.rc || {}) },
      n0 = G.u.m[0];
    rc(f, r, gd);
    const q = G.u.rc,
      i = f.h === G.u.club ? 0 : 1,
      one = { c: [G.u.club] };
    // the first matches of a coach are not records yet
    if (MUTE || n0 < 12) return;
    if (q.w > R.w && q.w >= 5) fdAdd('rec', fdPap('rec'), { x: `побед подряд ${q.w}` }, one);
    else if (q.u > R.u && q.u >= 10 && q.u % 5 === 0)
      fdAdd('rec', fdPap('rec'), { x: `матчей без поражений ${q.u}` }, one);
    else if (gd >= 4 && R.bw && gd > R.bw.g)
      fdAdd('rec', fdPap('rec'), { x: `самая крупная победа, ${r.s[i]}:${r.s[1 - i]}` }, one);
  };
  // letters tell about injuries, offers and promises
  const ms = msg;
  msg = (f, t, x, a) => {
    const m = ms(f, t, x, a);
    if (m && G) fdMsg(m);
    return m;
  };
  const ed = endDay;
  endDay = () => {
    const day = G.d;
    ed();
    fdRound(uc().lg, day);
    fdSoon();
    fdFlush();
  };
}
function fdMsg(m) {
  const u = G.u.club,
    c = uc();
  if (m.f === 'Врач команды' && /^Травма/.test(m.t)) {
    const n = m.t.replace(/^Травма[^:]*: /, ''),
      p = c.sq.map(P).find(q => pn(q) === n);
    if (p && p.inj)
      fdAdd(
        'inj',
        fdClub(u),
        { p: n, x: p.inj.n.toLowerCase(), u: fd(p.inj.u) },
        { p: p.id, c: [u] },
        rankIn(p) < 11 ? 1 : -2
      );
  } else if (m.a && m.a.t === 'offer') {
    const o = G.offers.find(q => q.id === m.a.id),
      p = o && P(o.p);
    if (p && o.t === 'buy')
      fdAdd(
        'rum',
        fdPap('rum'),
        { p: pn(p), o: cn(o.f), c: cn(u), ps: FDP[p.pos[0]] },
        { p: p.id, c: [u, o.f] }
      );
  } else if (m.f === 'Золотой мяч' && /^Победитель/.test(m.t)) {
    const e = gaOf(m.a.y),
      p = e && gaP(e.w);
    if (p)
      fdAdd(
        'gb',
        fdPap('gb'),
        { p: gaN(e.w), c: gaC(e.w) },
        { p: p.id, c: [e.w.ci].filter(x => x != null && C(x)) }
      );
  } else if (m.f === 'Новости') {
    const x = (m.x.match(/^Обещание (?:не )?выполнено: (.*?)\. (?:На следующей|Болельщики)/) || [])[1];
    if (m.t === 'Тренер не сдержал слово' && x)
      fdAdd('lie', fdPap('lie'), { c: cn(u), x: x[0].toLowerCase() + x.slice(1) }, { c: [u] });
    else if (m.t === 'Тренер сдержал слово' && x)
      fdAdd('kept', fdPap('kept'), { c: cn(u), x: x[0].toLowerCase() + x.slice(1) }, { c: [u] });
    else if (/ завершил карьеру$/.test(m.t)) {
      const n = m.t.replace(/ завершил карьеру$/, ''),
        a = parseInt(m.x);
      fdAdd('ret', fdPap('ret', n), { p: n, a: a ? `${a} ${fdPl(a, 'год', 'года', 'лет')}` : '' }, {});
    } else {
      const j = JR.findIndex(j => m.x.startsWith(`${j.n}, «${j.m}»`));
      if (j >= 0) fdAdd('press', 'm' + j, { c: cn(u), x: m.t.replace(/[.!]$/, '') }, { c: [u] });
    }
  }
}
const fdCtr = p =>
  fdAdd(
    'ctr',
    fdClub(G.u.club),
    { p: pn(p), c: cn(G.u.club), y: yr(p.ctr) },
    { p: p.id, c: [G.u.club] },
    rankIn(p) < 11 ? 0 : -2
  );
// what is coming and what is being looked at: both only when it is true
function fdSoon() {
  const u = G.u.club,
    f = fxOn(G.d + 1).find(q => !q.s && (q.h === u || q.a === u));
  if (f && f.k !== 'FR') {
    const d = isDrb(f),
      big = f.ko || EUR[f.k];
    if (d || big || chance(0.3))
      fdAdd(
        d ? 'derby' : 'next',
        fdClub(u),
        { c: cn(u), o: cn(f.h === u ? f.a : f.h), k: kName(f.k) },
        { c: [f.h, f.a], f: f.id }
      );
  }
  if (winOpen(G.d) && G.short.length && chance(0.07)) {
    const p = P(pick(G.short));
    if (p && p.c != null && p.c !== u && !p.loan)
      fdAdd(
        'look',
        fdPap('look'),
        { p: pn(p), c: cn(u), o: cn(p.c), ps: FDP[p.pos[0]] },
        { p: p.id, c: [u, p.c] }
      );
  }
  if (mo(G.d) === 7 && dm(G.d) === 3)
    fdAdd('open', fdClub(u), { c: cn(u), y: `${G.y}/${(G.y + 1) % 100}` }, { c: [u] });
}

// ---------- how a post looks ----------
const fdL = n =>
    n >= 1e6
      ? (n / 1e6).toFixed(1).replace('.', ',') + ' млн'
      : n >= 1e4
        ? Math.round(n / 1e3) + ' тыс.'
        : n >= 1e3
          ? (n / 1e3).toFixed(1).replace('.', ',') + ' тыс.'
          : String(n),
  FDI = {
    l: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20.300 4.300 12.700a5 5 0 0 1 7.100-7.100l.6.6.6-.6a5 5 0 0 1 7.100 7.100Z"/></svg>',
    n: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.500 11.500a8 8 0 0 1-11.700 7.100L4 20l1.300-4.600a8 8 0 1 1 15.200-3.900Z"/></svg>',
  };
const fdAv = (t, c) => `<i class="fd-av" style="background:${c}">${t}</i>`;
function fdWho(o) {
  const i = o.a.slice(1);
  if (o.a[0] === 'c') return { n: esc(cn(+i)), i: badge(C(+i)) };
  if (o.a[0] === 'l')
    return {
      n: kName(i),
      i:
        compPic(i) ||
        fdAv(
          kName(i)
            .split(/[ -]/)
            .map(x => x[0])
            .join('')
            .slice(0, 2)
            .toUpperCase(),
          (compTh(i) || {}).a || '#2F3B4C'
        ),
    };
  const m = FDM[+i] || FDM[0];
  return { n: m.n, i: fdAv(m.i, m.c) };
}
// the picture: a player, a score, the cup, the eleven of the round or just a scene
function fdPic(o) {
  const p = o.p != null && P(o.p),
    c = (o.c || []).filter(i => C(i)),
    k = FDK[o.k] || [0, 'bolelshiki', '0'],
    s = uMix(uSolid(C(o.a[0] === 'c' ? +o.a.slice(1) : (c[0] ?? G.u.club)))),
    st = `style="--a:${s[0]};--b:${s[1]};--c:${s[2]}"`;
  if (o.x && o.x.length === 11)
    return `<span class="u-cp fd-tw" ${st}>${o.x
      .map((id, i) => {
        const q = P(id);
        return q
          ? `<span style="left:${(TOW[i][2] * 100).toFixed(1)}%;top:${(88 - TOW[i][1] * 84).toFixed(1)}%">${face(q, 's')}<b class="ell">${esc(sn(q))}</b></span>`
          : '';
      })
      .join('')}</span>`;
  if (o.k0 && !p && o.k !== 'tow')
    return `<span class="u-cp" ${st}>${nwImg(k[1])}<span class="fd-cu">${tro(o.k0, '', 'data-flat="1"') || ''}</span><span class="u-cb fd-cb">${c.length ? badge(C(c[0])) : ''}<b class="wd" style="${uFit(kName(o.k0), TN(11, 12.5), TN(0.9, 1.1))}">${kName(o.k0)}</b></span></span>`;
  if (p)
    return `<span class="u-cp pl" data-hero="${p.id}" ${st}>${nwImg(k[1])}<span class="u-hr"></span><span class="u-cb fd-cb">${
      ['trn', 'trf', 'buy', 'sell', 'lnin', 'lnout', 'rum', 'look'].includes(o.k) && c.length
        ? c
            .slice(0, 2)
            .map(i => badge(C(i)))
            .join('')
        : ''
    }<b class="wd" style="${uFit(sn(p), TN(10.5, 12.5), TN(1.05, 1.3))}">${esc(sn(p))}</b></span></span>`;
  if (c.length > 1)
    return `<span class="u-cp" ${st}>${nwImg(k[1])}<span class="fd-sc">${badge(C(c[0]))}<b class="wd">${o.s || '–'}</b>${badge(C(c[1]))}</span><span class="u-cb"><b class="wd" style="${uFit(cn(c[0]) + ' – ' + cn(c[1]), TN(13.6, 15.8), TN(0.75, 0.85))}">${esc(cn(c[0]))} – ${esc(cn(c[1]))}</b></span></span>`;
  return `<span class="u-cp" ${st}>${nwImg(k[1])}${c.length ? `<span class="fd-sc">${badge(C(c[0]))}</span>` : ''}</span>`;
}
const fdFoot = o => `<span class="fd-f">${FDI.l}<b>${fdL(o.l)}</b>${FDI.n}<b>${fdL(o.n)}</b></span>`;
function fdCard(o) {
  const w = fdWho(o);
  return `<button class="u-cd fd-c" data-a="go:feed:${o.id}" data-fd="${o.id}"><span class="u-ch">${w.i}<span><b class="ell">${w.n}</b><small class="ell">${fd(o.d)}</small></span></span>${fdPic(o)}<span class="u-cx">${esc(o.t)}</span>${fdFoot(o)}</button>`;
}
// comments do not live in the save: the same post always gets the same ones
function fdCom(o) {
  const r = seeded(hash('fc' + o.id + o.k)),
    m = (FDK[o.k] || [0, '', '0'])[2],
    mix =
      m === '+'
        ? ['+', '+', '+', '0', '+', '?']
        : m === '-'
          ? ['-', '-', '0', '-', '+', '-']
          : m === '?'
            ? ['?', '?', '0', '?', '?', '0']
            : ['0', '0', '+', '0', '?', '0'],
    n = 4 + Math.floor(r() * 3),
    used = new Set(),
    nm = new Set(),
    get = (L, u) => {
      let i = 0;
      do i = Math.floor(r() * L.length);
      while (u.has(L[i]));
      u.add(L[i]);
      return L[i];
    };
  return Array.from({ length: n }, (_, i) => ({
    n: get(DCN, nm),
    t: get(FDC[mix[i]], used),
    l: Math.max(1, Math.round(o.l * 0.02 * r())),
  }));
}
// ---------- the screen of the feed ----------
const uFdS = i => {
  const o = (G.feed || []).find(x => x.id === i);
  if (!o) return '';
  return `${fdCard(o)
    .replace('<button', '<div')
    .replace(/<\/button>$/, '</div>')
    .replace(/ data-a="[^"]*"/, '')}<div class="fd-co sc" data-k="fdc"><h3>Комментарии</h3>${fdCom(o)
    .map(c => `<div><b>${esc(c.n)}</b><p>${esc(c.t)}</p><small>${FDI.l}${fdL(c.l)}</small></div>`)
    .join(
      ''
    )}${o.f != null && G.fx[o.f] && G.fx[o.f].s && (G.fx[o.f].h === G.u.club || G.fx[o.f].a === G.u.club) ? `<button class="u-bt" data-a="fxI:${o.f}">О матче</button>` : o.p != null && P(o.p) ? `<button class="u-bt" data-a="go:pl:${o.p}">Профиль игрока</button>` : ''}</div>`;
};
function fdHero(b) {
  for (const e of b.querySelectorAll('[data-hero]')) uHero(e.querySelector('.u-hr'), P(+e.dataset.hero), '');
}
U.side.fd = i => {
  const e = $('#uSd');
  if (!e) return;
  e.innerHTML = uFdS(i);
  mountKl();
  mountTro();
  fdHero(e);
};
U.open.fd = U.act.fd = () => {};
Object.assign(USS, { feed: 'club' });
uReg(
  'feed',
  a => {
    fdFlush();
    const L = G.feed || [];
    if (a.id != null) {
      U.sel.fd = a.id;
      delete a.id;
      U.see = 1;
    }
    uKeep('fd', L);
    return uPage({
      t: 'Лента',
      k: 'feed',
      cls: 'fd',
      b: `<div class="u-ls"><div class="sc u-sl" data-k="fd">${
        L.length
          ? uRows(
              L.map(o => {
                const w = fdWho(o);
                return `<button class="u-rw ${o.id === U.sel.fd ? 'on pri' : ''}" data-a="uRow:fd:${o.id}">${w.i}<span class="u-nm"><span class="fd-t">${esc(o.t)}</span><small class="ell">${w.n}, ${fds(o.d)}</small></span></button>`;
              })
            )
          : '<p class="u-em">Лента пуста. Новости появятся, когда пойдут дни.</p>'
      }</div></div><div class="fd-r" id="uSd">${L.length ? uFdS(U.sel.fd) : ''}</div>`,
    });
  },
  () => {
    uMvAll();
    uSeeP();
    const e = $('#uSd');
    if (e) fdHero(e);
  }
);
