(() => {
'use strict';
const $=q=>document.querySelector(q), KEY='urock.pyatnov.pilot.0.1', VERSION=7;
const bank=JSON.parse($('#bank-data').textContent);
const specs=[
 {title:'Архивный запрос',place:'Кабинет Пятнова',taskId:'fipi2025-446',clue:'Карточка лота и программа торгов',
  lines:[['Баюн','Гоша, у меня украли кота.','по телефону'],['Пятнов','Ты где?',''],['Баюн','В кафе.','по телефону'],['Пятнов','Значит, одного уже нашли.',''],['Баюн','Фарфорового, Гоша!','по телефону']],
  thought:'В Тушёвке даже коты заводят котов. Этот хотя бы не требует ужина.',
  context:'Пока Баюн присылает документы…',detail:'Пятнов раскрывает тетрадь. Решите задачу №12 ЕГЭ и введите ответ.',
  prompt:'Найдите точку минимума функции',formula:'<mi>y</mi><mo>=</mo><mi>x</mi><msqrt><mi>x</mi></msqrt><mo>−</mo><mn>3</mn><mi>x</mi><mo>+</mo><mn>17</mn>',
  hints:['Представьте <math><mi>x</mi><msqrt><mi>x</mi></msqrt></math> в виде <math><msup><mi>x</mi><mfrac><mn>3</mn><mn>2</mn></mfrac></msup></math> или примените правило производной произведения.',
  'Решите уравнение <math><msup><mi>y</mi><mo>′</mo></msup><mo>=</mo><mn>0</mn></math>, учитывая <math><mi>x</mi><mo>≥</mo><mn>0</mn></math>.','Определите, как меняется знак производной при переходе через найденную точку. В ответ запишите абсциссу экстремума.'],
  source:'задача 446 · стр. 120'},
 {title:'Осмотр витрины',place:'Кафе «Котофей»',taskId:'fipi2025-459',clue:'Осмотр замка и витрины',
  lines:[['Пятнов','Баюн, показывай место преступления.',''],['Феликс Чернов','Я бармен.',''],['Баюн','А я уже десять минут здесь.','']],
  thought:'Замок цел. Значит, стоит начать с тех, кому не пришлось его ломать.',
  context:'Короткая пауза после осмотра',detail:'Пятнов заканчивает запись в блокноте. Пока в кафе восстанавливают ход вечера, решите задачу.',
  prompt:'Найдите точку минимума функции',formula:'<mi>y</mi><mo>=</mo><mn>10</mn><mi>x</mi><mo>−</mo><mi>ln</mi><mo>(</mo><mi>x</mi><mo>−</mo><mn>5</mn><mo>)</mo><mo>+</mo><mn>3</mn>',
  hints:['Используйте <math><msup><mrow><mo>(</mo><mi>ln</mi><mi>u</mi><mo>)</mo></mrow><mo>′</mo></msup><mo>=</mo><mfrac><msup><mi>u</mi><mo>′</mo></msup><mi>u</mi></mfrac></math>. Сначала найдите область определения логарифма.',
  'Приведите производную к общему знаменателю и решите <math><msup><mi>y</mi><mo>′</mo></msup><mo>=</mo><mn>0</mn></math> на области определения.',
  'Определите, как меняется знак производной при переходе через найденную точку. В ответ запишите абсциссу экстремума.'],
  source:'задача 459 · стр. 121'},
 {title:'Семейная реликвия',place:'Кафе «Котофей»',taskId:'fipi2025-460',clue:'Старая квитанция Баюна',
  lines:[['Баюн','Это семейная ценность.',''],['Пятнов','Почему тогда продаёшь?',''],['Баюн','У меня временно отрицательное благополучие.','']],
  context:'Баюн ищет старую квитанцию',detail:'Пока хозяин кафе ищет документ, у Пятнова есть немного времени для математической разминки.',
  prompt:'Найдите точку максимума функции',formula:'<mi>y</mi><mo>=</mo><mi>ln</mi><mo>(</mo><mi>x</mi><mo>−</mo><mn>7</mn><mo>)</mo><mo>−</mo><mn>2</mn><mi>x</mi><mo>−</mo><mn>3</mn>',
  hints:['Используйте <math><msup><mrow><mo>(</mo><mi>ln</mi><mi>u</mi><mo>)</mo></mrow><mo>′</mo></msup><mo>=</mo><mfrac><msup><mi>u</mi><mo>′</mo></msup><mi>u</mi></mfrac></math>. Сначала найдите область определения логарифма.',
  'Приведите производную к общему знаменателю и решите <math><msup><mi>y</mi><mo>′</mo></msup><mo>=</mo><mn>0</mn></math> на области определения.',
  'Определите, как меняется знак производной при переходе через найденную точку. В ответ запишите абсциссу экстремума.'],
  source:'задача 460 · стр. 121'},
 {title:'Белый порошок',place:'Кафе «Котофей» · бар',taskId:'fipi2025-466',clue:'Сахарная пудра и журнал диммера',
  lines:[['Пятнов','Баюн, что за порошок?',''],['Феликс Чернов','Сахарная пудра. И я всё ещё бармен.','']],
  postline:'Преступление против диеты. Не наша юрисдикция.',
  context:'Феликс Чернов ищет журнал освещения',detail:'Пока бармен приносит упаковку и журнал диммера, Пятнов решает задачу.',
  prompt:'Найдите точку минимума функции',formula:'<mi>y</mi><mo>=</mo><mn>5</mn><mi>x</mi><mo>−</mo><mi>ln</mi><mo>(</mo><msup><mrow><mo>(</mo><mi>x</mi><mo>+</mo><mn>3</mn><mo>)</mo></mrow><mn>5</mn></msup><mo>)</mo><mo>+</mo><mn>6</mn>',
  hints:['Сначала определите область определения логарифма. В ней можно вынести показатель степени аргумента перед логарифмом.',
  'После преобразования используйте <math><msup><mrow><mo>(</mo><mi>ln</mi><mi>u</mi><mo>)</mo></mrow><mo>′</mo></msup><mo>=</mo><mfrac><msup><mi>u</mi><mo>′</mo></msup><mi>u</mi></mfrac></math> и найдите критические точки.',
  'Определите, как меняется знак производной при переходе через найденную точку. В ответ запишите абсциссу экстремума.'],
  source:'задача 466 · стр. 121'},
 {title:'Фотоархив',place:'Кафе «Котофей» · гардероб',taskId:'fipi2025-473',clue:'Фотоархив Алисы',
  lines:[['Алиса','У меня есть фотографии всех гостей.',''],['Пятнов','Ты всегда столько снимаешь?',''],['Алиса','Профессиональная привычка.',''],['Пятнов','Ты гардеробщица.',''],['Алиса','Временное прикрытие.','']],
  context:'Алиса собирает снимки',detail:'Пятнов ждёт, пока гардеробщица разложит свой архив, и решает ещё одну задачу.',
  prompt:'Найдите точку минимума функции',formula:'<mi>y</mi><mo>=</mo><mo>(</mo><mi>x</mi><mo>+</mo><mn>5</mn><mo>)</mo><mo>⋅</mo><msup><mi>e</mi><mrow><mi>x</mi><mo>−</mo><mn>5</mn></mrow></msup>',
  hints:['Примените <math><msup><mrow><mo>(</mo><mi>u</mi><mi>v</mi><mo>)</mo></mrow><mo>′</mo></msup><mo>=</mo><msup><mi>u</mi><mo>′</mo></msup><mi>v</mi><mo>+</mo><mi>u</mi><msup><mi>v</mi><mo>′</mo></msup></math> и <math><msup><mrow><mo>(</mo><msup><mi>e</mi><mi>u</mi></msup><mo>)</mo></mrow><mo>′</mo></msup><mo>=</mo><msup><mi>u</mi><mo>′</mo></msup><msup><mi>e</mi><mi>u</mi></msup></math>.',
  'Вынесите общий множитель <math><msup><mi>e</mi><mi>u</mi></msup></math>. Он положителен при любом допустимом значении аргумента.',
  'Определите, как меняется знак производной при переходе через найденную точку. В ответ запишите абсциссу экстремума.'],
  source:'задача 473 · стр. 122'},
 {title:'Два кота',place:'Кабинет Пятнова',taskId:'fipi2025-475',clue:'Сопоставление фотографий',
  lines:[['Пятнов','Два кадра одной витрины. Что же я упускаю?','']],
  postline:'За сорок пять минут у кота выросло ухо. Медицина Тушёвки совершила прорыв.',
  context:'Перед сравнением фотографий',detail:'Пятнов раскладывает снимки Алисы. После разминки нужно внимательно сопоставить детали.',
  prompt:'Найдите точку минимума функции',formula:'<mi>y</mi><mo>=</mo><mo>(</mo><mn>7</mn><mo>−</mo><mi>x</mi><mo>)</mo><mo>⋅</mo><msup><mi>e</mi><mrow><mn>7</mn><mo>−</mo><mi>x</mi></mrow></msup>',
  hints:['Используйте правило производной произведения и правило цепочки для экспоненты.',
  'Вынесите общий множитель <math><msup><mi>e</mi><mrow><mn>7</mn><mo>−</mo><mi>x</mi></mrow></msup></math>. Он всегда положителен.',
  'Решите <math><msup><mi>y</mi><mo>′</mo></msup><mo>=</mo><mn>0</mn></math>, проверьте смену знака производной и запишите абсциссу минимума.'],
  source:'задача 475 · стр. 122'},
 {title:'Когда исчез оригинал?',place:'Кабинет Пятнова',taskId:'fipi2025-476',clue:'Время исчезновения оригинала',
  lines:[['Пятнов','Теперь нужно восстановить последовательность событий. Снимки Алисы нам помогут.','']],
  thought:'Темнота скрыла не первую кражу, а её продолжение.',
  context:'Перед восстановлением хронологии',detail:'Пятнов готовит запись времени. Решите задачу, затем сопоставьте часы на фотографиях.',
  prompt:'Найдите точку максимума функции',formula:'<mi>y</mi><mo>=</mo><mo>(</mo><mi>x</mi><mo>+</mo><mn>3</mn><mo>)</mo><mo>⋅</mo><msup><mi>e</mi><mrow><mn>3</mn><mo>−</mo><mi>x</mi></mrow></msup>',
  hints:['Используйте правило производной произведения и правило цепочки для экспоненты.',
  'Вынесите общий множитель <math><msup><mi>e</mi><mrow><mn>3</mn><mo>−</mo><mi>x</mi></mrow></msup></math>. Он всегда положителен.',
  'Решите <math><msup><mi>y</mi><mo>′</mo></msup><mo>=</mo><mn>0</mn></math>, проверьте смену знака производной и запишите абсциссу максимума.'],
  source:'задача 476 · стр. 122'},
 {title:'Секрет аукционера',place:'Кафе «Котофей» · аукционный стол',taskId:'fipi2025-448',clue:'Частная сделка и страховой полис',
  lines:[['Валериан','Я весь вечер занимался благотворительностью.',''],['Пятнов','А это? Алиса сняла вас во время телефонного разговора.','показывает снимок'],['Валериан','И деловыми переговорами.','']],
  context:'Валериан достаёт деловые бумаги',detail:'Пока аукционер собирает документы, решите задачу. Затем изучите его объяснения и свидетельство Алисы.',
  prompt:'Найдите наименьшее значение функции',formula:'<mi>y</mi><mo>=</mo><mi>x</mi><msqrt><mi>x</mi></msqrt><mo>−</mo><mn>9</mn><mi>x</mi><mo>+</mo><mn>25</mn>',
  domain:'<mo>[</mo><mn>1</mn><mo>;</mo><mn>50</mn><mo>]</mo>',
  hints:['Представьте <math><mi>x</mi><msqrt><mi>x</mi></msqrt></math> в виде <math><msup><mi>x</mi><mfrac><mn>3</mn><mn>2</mn></mfrac></msup></math> или используйте правило производной произведения.',
  'Решите <math><msup><mi>y</mi><mo>′</mo></msup><mo>=</mo><mn>0</mn></math>. Проверьте принадлежность найденной точки отрезку.',
  'Сравните значения функции на концах отрезка и в критических точках. В ответ запишите наименьшее значение, а не абсциссу.'],
  source:'задача 448 · стр. 120'},
 {title:'Чужая реликвия',place:'Кабинет Пятнова',taskId:'fipi2025-471',clue:'Музейный каталог и полученное письмо',
  lines:[['Пятнов','Среди бумаг Валериана — письмо от реставратора. Проверю, о какой фигурке идёт речь в музейном каталоге.','']],
  thought:'У фарфорового кота оказалась биография длиннее, чем у его владельца.',
  context:'Пятнов ищет старую каталожную запись',detail:'Решите задачу. Затем сопоставьте признаки из письма с открытым музейным каталогом.',
  prompt:'Найдите наименьшее значение функции',formula:'<mi>y</mi><mo>=</mo><mn>12</mn><mi>x</mi><mo>−</mo><mi>ln</mi><mo>(</mo><mn>12</mn><mi>x</mi><mo>)</mo><mo>+</mo><mn>4</mn>',
  domain:'<mo>[</mo><mfrac><mn>1</mn><mn>24</mn></mfrac><mo>;</mo><mfrac><mn>5</mn><mn>24</mn></mfrac><mo>]</mo>',
  hints:['Примените <math><msup><mrow><mo>(</mo><mi>ln</mi><mi>u</mi><mo>)</mo></mrow><mo>′</mo></msup><mo>=</mo><mfrac><msup><mi>u</mi><mo>′</mo></msup><mi>u</mi></mfrac></math>. Учтите множитель производной внутренней функции.',
  'Решите уравнение производной и проверьте, лежит ли точка на заданном отрезке.',
  'Сравните значения функции на концах и в критической точке. Нужно значение функции, не координата точки.'],
  source:'задача 471 · стр. 122'},
 {title:'Ключ',place:'Кафе «Котофей»',taskId:'fipi2025-464',clue:'Ключи, гардероб и свидетельство Алисы',
  lines:[['Пятнов','Бармен, ещё вопрос.',''],['Баюн','ГОША, ЭТО МОЁ КАФЕ!',''],['Полина','В половине десятого я открывала витрину и проверяла подлинник. После этого витрину не трогала.','']],
  postSpeaker:'Полина',postline:'Я… не могу объяснить, почему на снимке другая фигурка. Возможно, я ошиблась при осмотре.',
  context:'Проверяем записи',detail:'Пока Баюн и Алиса ищут журналы, решите задачу. Затем исследуйте документы и проверьте показание Полины.',
  prompt:'Найдите наибольшее значение функции',formula:'<mi>y</mi><mo>=</mo><mn>9</mn><mi>ln</mi><mo>(</mo><mi>x</mi><mo>+</mo><mn>7</mn><mo>)</mo><mo>−</mo><mn>9</mn><mi>x</mi><mo>+</mo><mn>4</mn>',
  domain:'<mo>[</mo><mo>−</mo><mn>6,5</mn><mo>;</mo><mn>0</mn><mo>]</mo>',
  hints:['Найдите область определения логарифма. Используйте <math><msup><mrow><mo>(</mo><mi>ln</mi><mi>u</mi><mo>)</mo></mrow><mo>′</mo></msup><mo>=</mo><mfrac><msup><mi>u</mi><mo>′</mo></msup><mi>u</mi></mfrac></math>.',
  'Приведите производную к общему знаменателю, решите уравнение и проверьте, входит ли критическая точка в отрезок.',
  'Сравните значения функции на концах отрезка и в критической точке. Нужно именно наибольшее значение функции.'],
  source:'задача 464 · стр. 121'},
 {title:'Футляр',place:'Кафе «Котофей» · гардероб',taskId:'fipi2025-469',clue:'Две фигурки в футляре',
  lines:[['Полина','Там только инструменты.',''],['Алиса','Тогда у ваших кисточек очень фарфоровый голос.','']],
  consent:'Хорошо. Только осторожно: там хрупкие вещи. Я хочу, чтобы их увидели при свидетелях.',
  context:'Перед осмотром',detail:'Решите задачу. Затем предъявите уже собранные материалы и попросите разрешение на осмотр.',
  prompt:'Найдите наименьшее значение функции',formula:'<mi>y</mi><mo>=</mo><mn>9</mn><mi>x</mi><mo>−</mo><mi>ln</mi><mo>(</mo><msup><mrow><mo>(</mo><mi>x</mi><mo>+</mo><mn>5</mn><mo>)</mo></mrow><mn>9</mn></msup><mo>)</mo>',
  domain:'<mo>[</mo><mo>−</mo><mn>4,5</mn><mo>;</mo><mn>0</mn><mo>]</mo>',
  hints:['Начните с области определения логарифма. Показатель степени нечётный, поэтому аргумент положителен при <math><mi>x</mi><mo>+</mo><mn>5</mn><mo>&gt;</mo><mn>0</mn></math>.',
  'На области определения используйте свойство логарифма степени и правило <math><msup><mrow><mo>(</mo><mi>ln</mi><mi>u</mi><mo>)</mo></mrow><mo>′</mo></msup><mo>=</mo><mfrac><msup><mi>u</mi><mo>′</mo></msup><mi>u</mi></mfrac></math>.',
  'Сравните значения на концах отрезка и в критической точке. Запишите наименьшее значение функции, не координату точки.'],
  source:'задача 469 · стр. 121'},
 {title:'Заключение',place:'Кабинет Пятнова',taskId:'fipi2025-451',clue:'Сводка материалов дела',
  lines:[['Пятнов','У нас есть фотографии, документы, показания и обе фигурки. Теперь соберём единую версию.','']],
  context:'Последняя математическая разминка',detail:'Решите задачу, затем свяжите каждый вывод с подтверждающими материалами. Не принимайте подозрения за доказательства.',
  prompt:'Найдите наибольшее значение функции',formula:'<mi>y</mi><mo>=</mo><mn>7</mn><mo>+</mo><mn>12</mn><mi>x</mi><mo>−</mo><mn>4</mn><mi>x</mi><msqrt><mi>x</mi></msqrt>',
  domain:'<mo>[</mo><mn>0</mn><mo>;</mo><mn>12</mn><mo>]</mo>',
  hints:['Представьте <math><mi>x</mi><msqrt><mi>x</mi></msqrt></math> в виде <math><msup><mi>x</mi><mfrac><mn>3</mn><mn>2</mn></mfrac></msup></math> или используйте правило производной произведения.',
  'Найдите критические точки на данном отрезке. Отдельно учтите его левый конец <math><mi>x</mi><mo>=</mo><mn>0</mn></math>.',
  'Вычислите значения функции в критических точках и на обоих концах отрезка. Выберите наибольшее значение.'],
  source:'задача 451 · стр. 120'},
 {title:'Финал',place:'Кафе «Котофей»',taskId:null,clue:'',
  lines:[['Пятнов','Теперь всё ясно. Снимки 20:30 и 21:15 показывают разные фигурки. Первая подмена произошла ещё до темноты.',''],
  ['Пятнов','Около 21:10 Полина оказалась у витрины с футляром и рабочим ключом. Оригинал убрали в футляр, а в витрине оставили муляж.',''],
  ['Пятнов','В 21:59 футляр снова выдали Полине. В традиционную минуту темноты она убрала и муляж: чтобы сорвать передачу, скрыть время подмены и не отдать покупателю подделку.',''],
  ['Пятнов','Вот почему в двух отделениях оказались обе фигурки. Фотографии, ключ, журнал выдачи и совпадающее музейное клеймо связали все события.',''],
  ['Полина','Я спасала музейный экспонат.',''],
  ['Пятнов','Возможно. Но благородный мотив не превращает чужой ключ в собственный.',''],
  ['Пятнов','Сахарная пудра и настроенный заранее диммер объясняют следы у барной стойки. Они не доказывают подмену.',''],
  ['Пятнов','Долги Баюна, полис и переговоры Валериана не доказывают кражу. Валериан получил предупреждение и скрыл его — это будет рассмотрено отдельно.',''],
  ['Пятнов','Аукцион отменён. Обе фигурки документируем и передаём для официального разбирательства. Происхождение и право собственности установит официальная экспертиза.',''],
  ['Баюн','А подделку потом можно оставить? Выставлю как предмет с богатой криминальной историей.',''],
  ['Пятнов','Баюн, с тебя кофе.',''],
  ['Баюн и Феликс Чернов','С какого именно?','']],
  thought:'В Тушёвке преступления раскрывались быстрее, чем исчезала предпринимательская жилка.'}
];
for(const spec of specs){if(spec.taskId===null)continue;spec.task=bank.tasks.find(t=>t.id===spec.taskId&&t.type==='number');if(!spec.task)throw Error('Несовместимый банк: '+spec.taskId);}
const phases=['ring','dialogue','thought','inspect','ready','task','evidence','compare','timeline','postline','suspect','catalog','keyReview','challenge','caseRequest','consent','caseExamine','verdict','completed'], inspectedKeys=['podium','lock','dark'];
const compareKeys=['0-ear','0-tail','1-ear','1-tail'],intervals=['before','between','later','dark'],catalogKeys=['chip','stamp'],keyReviewKeys=['keys','reserve','cloak','witness'],challengeOptions=['conflict','no-access','guilty'],caseBaseKeys=['a','b'],caseMarkKeys=['ear','tail','stamp'];
const boardSpec=[
 {title:'Виновник',question:'Кто совершил двойную подмену?',options:[
  ['bayun','Баюн'],['github','Феликс Чернов'],['valerian','Валериан Серый'],['polina','Полина Вершинина'],['alice','Алиса']],
  correct:['polina'],groups:[[4,5],[9],[10]],missing:'Кто имел доступ и у кого нашли обе фигурки? Сопоставьте снимки, записи и вещественный осмотр.',
  wrong:{bayun:'E03 объясняет покупку статуэтки, а финансовые трудности не доказывают подмену. Сопоставьте E10 и E11.',github:'E04 объясняет пудру и настройку диммера; это не подтверждает, кто подменил фигурку. Проверьте E10 и E11.',valerian:'E08 устанавливает скрытую сделку и финансовую заинтересованность, но не владение рабочим ключом и футляром. Проверьте E10 и E11.',alice:'E10 фиксирует хранение и выдачу футляра по номерку. Сопоставьте, кому был выдан ключ и у кого обнаружено содержимое в E11.'}},
 {title:'Время',question:'Когда исчез подлинник?',options:[
  ['before','До 20:30'],['interval','Между 20:30 и 21:15'],['approx','Около 21:10 — по свидетельству и записи'],['half','В 21:30'],['dark','В 22:00, в темноте'],['after','После включения света']],
  correct:['interval','approx'],groups:[[4,5],[6]],missing:'Сопоставьте два снимка и установленный интервал по часам. Для уточнения до 21:10 понадобится дополнительное свидетельство.',
  wrong:{before:'На первом снимке E05 в 20:30 ещё видна фигурка с признаками подлинника. Проверьте хронологию E07.',half:'В E05 и E06 видны отличия фигурки уже на снимке 21:15. Сопоставьте это с хронологией E07.',dark:'В E06 различие фигурок заметно до отключения света. Проверьте интервал E07.',after:'E07 показывает, что признаки подлинника изменились гораздо раньше включения света. Сверьте кадры.'}},
 {title:'Способ',question:'Как подменили оригинал и куда его убрали?',options:[
  ['break','Разбили стекло витрины и вынесли фигурку'],['key','Открыли витрину штатным ключом, оригинал спрятали в футляре, оставив муляж'],['sale','Получили оригинал после торгов и подменили его'],['no-open','Вынесли фигурку через гардероб, не открывая витрину']],
  correct:['key'],groups:[[4,5],[9],[10]],missing:'Как открыли витрину, как установили подмену и где обнаружили оригинал? Нужны записи о доступе, снимки и протокол осмотра.',
  wrong:{break:'E02 фиксирует целую витрину и отсутствие видимых следов взлома. Сопоставьте записи E10 с обнаруженными предметами E11.',sale:'По E01 главный лот должны были передать после темноты, а на снимках E06 различие есть раньше.', 'no-open':'E05 показывает фигурку внутри запертой витрины, E10 содержит записи о её ключах. Сопоставьте это с E11.'}},
 {title:'Мотив',question:'Какая цель наиболее обоснована собранными материалами?',options:[
  ['insurance','Получить страховую выплату'],['museum','Сохранить музейную вещь и остановить продажу'],['debt','Погасить долги владельца кафе'],['accident','Случайная ошибка при упаковке']],
  correct:['museum'],groups:[[8],[10]],missing:'Что связывает документальное предупреждение о происхождении лота с найденной фигуркой?',
  wrong:{insurance:'E08 показывает условия полиса, но выплата не гарантирована. Найдите материал о причинах предупреждения перед торгами.',debt:'E03 и E08 сообщают о финансовых обстоятельствах, но они не связывают мотив с найденной фигуркой. Сопоставьте E09 и E11.',accident:'E09 содержит предварительное письменное предупреждение, а E11 — две разные фигурки в двух отделениях. Это не похоже на одну случайную ошибку.'}},
 {title:'Второе исчезновение',question:'Почему опустела витрина во время минуты темноты?',options:[
  ['first','Тогда впервые забрали оригинал'],['dimmer','Свет выключился, и фигурка исчезла из-за сбоя'],['dummy','Чтобы убрать муляж, сорвать передачу покупателю и скрыть первую подмену'],['buyer','Чтобы передать оригинал покупателю именно в темноте']],
  correct:['dummy'],groups:[[0],[4,5],[9],[10]],missing:'Что должны были передать после темноты? Сопоставьте программу, различие фигурок, выдачу футляра и его содержимое.',
  wrong:{first:'По E06 и E07 подлинник исчез раньше, чем погас свет. Проверьте, какой предмет оставался в витрине.',dimmer:'E04 подтверждает запланированное выключение света, а E11 показывает два материальных предмета. Сопоставьте события.',buyer:'В E01 передача назначена после минуты темноты, а E11 фиксирует обе фигурки в футляре, не у покупателя.'}}
];
const boardDefaults=()=>({verdictRows:boardSpec.map(()=>({value:'',cards:[]})),verdictIndex:0,verdictChecked:[],verdictDone:false,finalAt:0});
function verdictActivity(p){return p.verdictIndex!==0||p.verdictChecked.length>0||p.verdictDone||p.verdictRows.some(r=>r.value!==''||r.cards.length>0);}
function verdictGroups(i,row){return i===1&&row.value==='approx'?[...boardSpec[i].groups,[9]]:boardSpec[i].groups;}
function supportingCards(i,row){const useful=new Set(verdictGroups(i,row).flat());if(i===2)useful.add(1);return row.cards.filter(k=>useful.has(k));}
function evaluateVerdict(i,row){
 const b=boardSpec[i];
 if(!row.value)return {status:'incomplete',message:'Выберите вывод в этом блоке.'};
 if(!b.correct.includes(row.value))return {status:'wrong',message:b.wrong[row.value]||'Проверьте вывод, сопоставив материалы дела.'};
 const groups=verdictGroups(i,row);
 if(!groups.every(g=>g.some(c=>row.cards.includes(c))))return {status:'incomplete',message:i===1&&row.value==='approx'&&!row.cards.includes(9)?'Для оценки времени около 21:10 требуется свидетельство и запись в E10. '+b.missing:b.missing};
 return {status:'ok',message:'Вывод обоснован: выбранных материалов достаточно.'+(row.cards.length>supportingCards(i,row).length?' Дополнительные карточки не понадобились для обоснования.':'')+(i===3?' Это обоснованная версия мотива; признание ещё не прозвучало.':'')};
}
function verdictValid(p){return p.verdictRows.every((r,i)=>evaluateVerdict(i,r).status==='ok');}
const lateDefaults=()=>({keyReviewed:[],challengeCards:[],challengeConclusion:'',challengeDone:false,caseBases:[],caseMarks:[]});
const markDefaults=()=>({marks:[],interval:'',note:'',noteState:'',catalogMarks:[],...lateDefaults(),...boardDefaults()});
const newToken=()=>globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
const token=newToken();
const clone=o=>JSON.parse(JSON.stringify(o));
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eid=i=>'E'+String(i+1).padStart(2,'0');
function newStep(i){return {taskId:specs[i].taskId,phase:i===0?'ring':'dialogue',line:0,seenLines:0,thoughtSeen:false,draft:'',attempts:[],hints:0,solved:false,opened:false,finished:false,inspected:[],...markDefaults(),activeMs:0,pausedMs:0,hiddenMs:0};}
function fresh(){return {schemaVersion:VERSION,game:'pyatnov-pilot',id:newToken(),bankVersion:'fipi2025-26-v1',scene:0,steps:specs.map((_,i)=>newStep(i)),settings:{motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,scale:'normal'},updated:Date.now(),revision:0,writer:token};}
let S=fresh();
const inOffice=i=>i===0||i===5||i===6||i===8||i===11;
let audioStorage=null;try{audioStorage=localStorage;}catch{}
const ambience=window.PyatnovAmbience?.create({
 tracks:{office:$('#rain-audio'),cafe:$('#jazz-audio')},storage:audioStorage,visible:!document.hidden,
 notify:state=>{
  const b=$('#sound-toggle');if(b){b.textContent=state.volume===0?'Звук: 0%':!state.enabled?'Звук: выкл.':state.unlocked?'Звук: вкл.':'Включить звук';b.setAttribute('aria-pressed',String(state.enabled&&state.unlocked&&state.volume>0));}
  const check=$('#sound-enabled');if(check)check.checked=state.enabled;
  const volume=$('#sound-volume');if(volume&&document.activeElement!==volume)volume.value=String(state.volume);
  const label=$('#sound-volume-value');if(label)label.textContent=state.volume+'%';
 }
});

const P=()=>S.steps[S.scene], spec=()=>specs[S.scene], solvedCount=()=>S.steps.filter(p=>p.solved).length;
function isClue(p,i){return p.solved&&(i===5?p.marks.length===4&&p.phase!=='compare':i===6?p.interval==='between'&&p.phase!=='timeline':i===8?p.catalogMarks.length===2&&p.phase!=='catalog':i===9?p.keyReviewed.length===4&&p.phase!=='keyReview':i===10?p.caseMarks.length===3&&p.phase!=='caseExamine':true);}
const clueCount=()=>S.steps.filter(isClue).length;
function validBundle(cards){return cards.some(i=>i===4||i===5)&&cards.includes(6)&&cards.includes(9)&&cards.every(i=>[4,5,6,9].includes(i));}
function challengeCorrect(p){return validBundle(p.challengeCards)&&p.challengeConclusion==='conflict';}
function decimal(s){s=String(s).trim().replace(',','.').replace(/^−/,'-');if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)||s.length>64)return null;let neg=s[0]==='-';s=s.replace(/^[+-]/,'');let [a,b='']=s.split('.');a=a.replace(/^0+/,'')||'0';b=b.replace(/0+$/,'');return (neg&&(a!=='0'||b)?'-':'')+a+(b?'.'+b:'');}
function check(v,i=S.scene){let n=decimal(v);return !specs[i]?.task||n===null?'format':specs[i].task.answers.some(a=>decimal(a)===n)?'correct':'wrong';}
const int=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max,flag=x=>typeof x==='boolean',ms=x=>Number.isSafeInteger(x)&&x>=0;
function validStep(p,i,active){
 const n=specs[i].lines.length,postThought=i===1||i===6||i===8,postLine=i===3||i===5||i===9;
 if(!p||!ms(p.earlierAttempts??0)||p.taskId!==specs[i].taskId||!phases.includes(p.phase)||!int(p.line,n-1)||!int(p.seenLines,n)||!int(p.hints,3)||typeof p.draft!=='string'||p.draft.length>64||!Array.isArray(p.attempts)||p.attempts.length>1000||!p.attempts.every(a=>a&&typeof a.value==='string'&&a.value.length<=64&&['correct','wrong'].includes(a.result)&&check(a.value,i)===a.result&&Number.isFinite(a.time))||!['thoughtSeen','solved','opened','finished'].every(k=>flag(p[k]))||!['activeMs','pausedMs','hiddenMs'].every(k=>ms(p[k]))||!Array.isArray(p.inspected)||p.inspected.some(k=>!inspectedKeys.includes(k))||new Set(p.inspected).size!==p.inspected.length||!Array.isArray(p.marks)||p.marks.some(k=>!compareKeys.includes(k))||new Set(p.marks).size!==p.marks.length||!['',...intervals].includes(p.interval)||typeof p.note!=='string'||p.note.length>400||!['','saved','skipped'].includes(p.noteState)||!Array.isArray(p.catalogMarks)||p.catalogMarks.some(k=>!catalogKeys.includes(k))||new Set(p.catalogMarks).size!==p.catalogMarks.length||!Array.isArray(p.keyReviewed)||p.keyReviewed.some(k=>!keyReviewKeys.includes(k))||new Set(p.keyReviewed).size!==p.keyReviewed.length||!Array.isArray(p.challengeCards)||p.challengeCards.some(k=>!int(k,9))||new Set(p.challengeCards).size!==p.challengeCards.length||!['',...challengeOptions].includes(p.challengeConclusion)||!flag(p.challengeDone)||!Array.isArray(p.caseBases)||p.caseBases.some(k=>!caseBaseKeys.includes(k))||new Set(p.caseBases).size!==p.caseBases.length||!Array.isArray(p.caseMarks)||p.caseMarks.some(k=>!caseMarkKeys.includes(k))||new Set(p.caseMarks).size!==p.caseMarks.length||!Array.isArray(p.verdictRows)||p.verdictRows.length!==boardSpec.length||!p.verdictRows.every((r,k)=>r&&typeof r.value==='string'&&(r.value===''||boardSpec[k].options.some(([v])=>v===r.value))&&Array.isArray(r.cards)&&r.cards.every(v=>int(v,10))&&new Set(r.cards).size===r.cards.length)||!int(p.verdictIndex,4)||!Array.isArray(p.verdictChecked)||p.verdictChecked.some(k=>!int(k,4))||new Set(p.verdictChecked).size!==p.verdictChecked.length||!flag(p.verdictDone)||!ms(p.finalAt))return false;
 if(!active)return p.phase==='dialogue'&&p.line===0&&p.seenLines===0&&!p.thoughtSeen&&!p.draft&&!p.attempts.length&&!p.hints&&!p.solved&&!p.opened&&!p.finished&&!p.inspected.length&&!p.marks.length&&!p.interval&&!p.note&&!p.noteState&&!p.catalogMarks.length&&!p.keyReviewed.length&&!p.challengeCards.length&&!p.challengeConclusion&&!p.challengeDone&&!p.caseBases.length&&!p.caseMarks.length&&!verdictActivity(p)&&!p.finalAt&&!p.activeMs&&!p.pausedMs&&!p.hiddenMs;
 if(i===12){return !p.solved&&!p.opened&&!p.draft&&!p.attempts.length&&!p.hints&&!p.inspected.length&&!p.marks.length&&!p.interval&&!p.note&&!p.noteState&&!p.catalogMarks.length&&!p.keyReviewed.length&&!p.challengeCards.length&&!p.challengeConclusion&&!p.challengeDone&&!p.caseBases.length&&!p.caseMarks.length&&!verdictActivity(p)&&!p.activeMs&&!p.pausedMs&&!p.hiddenMs&&(['dialogue','thought','completed'].includes(p.phase))&&(p.phase==='dialogue'?p.seenLines===p.line+1&&!p.thoughtSeen&&!p.finished&&!p.finalAt:p.seenLines===n&&p.thoughtSeen&&p.finished===(p.phase==='completed')&&Boolean(p.finalAt)===p.finished);}
 if(p.finalAt||i!==11&&(p.phase==='verdict'||verdictActivity(p))||i===11&&verdictActivity(p)&&!['verdict','completed'].includes(p.phase)||i===11&&p.phase==='verdict'&&!p.opened||i===11&&p.verdictDone!==(p.phase==='completed')||i===11&&p.verdictDone&&(!verdictValid(p)||p.verdictChecked.length!==5))return false;
 if(p.solved!==p.attempts.some(a=>a.result==='correct')||p.opened&&!isClue(p,i)||p.finished&&(!p.opened||p.phase!=='completed')||p.phase==='completed'&&!p.finished||p.attempts.some((a,j)=>a.result==='correct'&&j!==p.attempts.length-1))return false;
 const solvedPhase=['evidence','completed'].includes(p.phase)||postThought&&p.phase==='thought'||postLine&&p.phase==='postline'||i===5&&p.phase==='compare'||i===6&&['timeline','suspect'].includes(p.phase)||i===8&&p.phase==='catalog'||i===9&&['keyReview','challenge'].includes(p.phase)||i===10&&['caseRequest','consent','caseExamine'].includes(p.phase)||i===11&&p.phase==='verdict';
 if(p.solved!==solvedPhase)return false;
 if(i!==0&&p.phase==='ring'||i!==1&&(p.phase==='inspect'||p.inspected.length)||i===1&&['ready','task','evidence','thought','completed'].includes(p.phase)&&p.inspected.length!==3)return false;
 if(i!==5&&(p.phase==='compare'||p.marks.length)||i===5&&p.marks.length&&!p.solved||i===5&&['evidence','postline','completed'].includes(p.phase)&&p.marks.length!==4)return false;
 if(i!==6&&(p.phase==='timeline'||p.phase==='suspect'||p.interval||p.note||p.noteState)||i===6&&p.interval&&!p.solved||i===6&&p.phase==='timeline'&&p.interval==='between'||i===6&&['evidence','thought','suspect','completed'].includes(p.phase)&&p.interval!=='between')return false;
 if(i===6&&(p.note||p.noteState)&&!['suspect','completed'].includes(p.phase)||i===6&&p.phase==='suspect'&&p.noteState||i===6&&p.phase==='completed'&&!p.noteState||p.noteState==='saved'&&!p.note.trim()||p.noteState==='skipped'&&p.note)return false;
 if(i!==8&&(p.phase==='catalog'||p.catalogMarks.length)||i===8&&p.catalogMarks.length&&!p.solved||i===8&&['evidence','thought','completed'].includes(p.phase)&&p.catalogMarks.length!==2)return false;
 if(i!==9&&(['keyReview','challenge'].includes(p.phase)||p.keyReviewed.length||p.challengeCards.length||p.challengeConclusion||p.challengeDone)||i===9&&p.keyReviewed.length&&!p.solved||i===9&&['evidence','challenge','postline','completed'].includes(p.phase)&&p.keyReviewed.length!==4)return false;
 if(i===9&&(p.challengeCards.length||p.challengeConclusion||p.challengeDone)&&!['challenge','postline','completed'].includes(p.phase)||i===9&&['challenge','postline','completed'].includes(p.phase)&&!p.opened||i===9&&p.challengeDone!==['postline','completed'].includes(p.phase)||i===9&&p.challengeDone&&!challengeCorrect(p))return false;
 if(i!==10&&(['caseRequest','consent','caseExamine'].includes(p.phase)||p.caseBases.length||p.caseMarks.length)||i===10&&(p.caseBases.length||p.caseMarks.length)&&!['caseExamine','evidence','completed'].includes(p.phase)||i===10&&p.caseMarks.includes('stamp')&&p.caseBases.length!==2||i===10&&['evidence','completed'].includes(p.phase)&&(p.caseMarks.length!==3||p.caseBases.length!==2))return false;
 if(p.phase==='ring'&&(p.seenLines!==0||p.thoughtSeen)||p.phase==='dialogue'&&(p.seenLines!==p.line+1||p.thoughtSeen)||!['ring','dialogue'].includes(p.phase)&&p.seenLines!==n)return false;
 if(i===0&&p.thoughtSeen!==!['ring','dialogue'].includes(p.phase)||postThought&&p.thoughtSeen!==['thought','suspect','completed'].includes(p.phase)||i!==0&&!postThought&&p.thoughtSeen||i!==0&&!postThought&&p.phase==='thought'||!postLine&&p.phase==='postline')return false;
 if((postThought&&p.phase==='thought'||postLine&&p.phase==='postline'||i===6&&p.phase==='suspect')&&!p.opened)return false;
 if(!(solvedPhase||p.phase==='task')&&(p.attempts.length||p.hints||p.draft||p.activeMs||p.pausedMs||p.hiddenMs))return false;
 return true;
}
function valid(s){
 if(!s||s.schemaVersion!==VERSION||s.game!=='pyatnov-pilot'||s.bankVersion!=='fipi2025-26-v1'||typeof s.id!=='string'||!int(s.scene,specs.length-1)||!Array.isArray(s.steps)||s.steps.length!==specs.length||!s.settings||!flag(s.settings.motion)||!['normal','large','largest'].includes(s.settings.scale)||!['revision','updated'].every(k=>ms(s[k]))||typeof s.writer!=='string')return false;
 return s.steps.every((p,i)=>validStep(p,i,i<=s.scene)&&(i>=s.scene||p.finished));
}
function migrate(s){
 if([2,3,4,5,6].includes(s?.schemaVersion)){const count={2:3,3:5,4:7,5:9,6:11}[s.schemaVersion];if(!Array.isArray(s.steps)||s.steps.length!==count||!int(s.scene,count-1))return null;return {...s,schemaVersion:VERSION,steps:[...s.steps.map(p=>({...markDefaults(),...p,...(s.schemaVersion<6?lateDefaults():{}),catalogMarks:s.schemaVersion>=5?p.catalogMarks:[],...boardDefaults()})),...specs.slice(count).map((_,i)=>newStep(i+count))]};}
 if(s?.schemaVersion!==1)return s;
 if(s.game!=='pyatnov-pilot'||s.taskId!==specs[0].taskId||s.e01!==s.solved)return null;
 const n=fresh();for(const k of ['id','bankVersion','settings','updated','revision','writer'])n[k]=s[k];
 const p=n.steps[0];for(const k of ['taskId','phase','line','seenLines','thoughtSeen','draft','attempts','hints','solved','opened','finished','activeMs','pausedMs','hiddenMs'])p[k]=s[k];
 return n;
}
let storageMode='ok',broken=null,blocked=false,expected=0,dirty=false,writerOwned=false,pending=false,modalKind='',lastFocus=null,toastTimer=null,saveTimer=null,saveNotice=null;
const panel=$('#panel'),sceneBody=$('#scene-body'),toast=$('#toast');
let timeState=null,timeMark=performance.now();
function clockKind(){if(P().phase!=='task'||P().solved)return null;if(modalKind!=='task')return 'pausedMs';if(document.hidden)return 'hiddenMs';return 'activeMs';}
function tick(){let now=performance.now();if(timeState){let d=Math.max(0,Math.round(now-timeMark));P()[timeState]+=d;}timeMark=now;timeState=clockKind();}
function announce(message){toast.hidden=false;toast.textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,3200);}
function button(text,action,cl='primary'){return '<button type="button" class="'+cl+'" data-action="'+action+'">'+escape(text)+'</button>';}
function warn(message,buttons=''){saveNotice={message,buttons};}
function saveStatusText(){if(checking)return 'Проверяем…';return storageMode==='ok'&&!blocked?dirty?'Сохраняем…':'Сохранено':storageMode==='memory'?'Только в этой вкладке':storageMode==='blocked'?'Автосохранение недоступно':blocked?'Другая вкладка управляет':'Не сохранено';}
function caseSaveHtml(){return '<div class="save-compact"><div><strong>Сохранение: '+escape(saveStatusText())+'</strong>'+(saveNotice?'<div class="muted">'+escape(saveNotice.message)+'</div>':'')+'</div><div class="row">'+(saveNotice?.buttons||button('Экспорт','export','ghost'))+'</div></div>';}
function storageStatus(){
 const mark=$('#save-status');const problem=storageMode!=='ok'||blocked;
 mark.hidden=!problem;mark.textContent=problem?'!':'';mark.title=saveStatusText();
 if(modalKind==='case'&&panel.open){const node=$('#case-save');if(node){const html=caseSaveHtml();if(node.__statusMarkup!==html){node.__statusMarkup=html;node.innerHTML=html;}}}
}
function showFailure(message){releaseWriter();canReclaim=false;storageMode='blocked';blocked=true;writerOwned=false;warn(message+' Играть можно без автосохранения.',button('Продолжить','memory','ghost')+button('Экспорт','export','ghost'));storageStatus();}
function parseStored(raw){const s=migrate(JSON.parse(raw));if(!valid(s))throw Error('Повреждённое сохранение');return s;}
const lockName=KEY+'.active',leaseKey=KEY+'.lease';
const locks=window.navigator?.locks;
let generation=0,releaseLock=null,checking=false,suspended=false,canReclaim=false;
function releaseWriter(){
 generation++;checking=false;
 if(releaseLock){releaseLock();releaseLock=null;}
 if(!locks&&writerOwned)try{if(JSON.parse(localStorage.getItem(leaseKey))?.id===token)localStorage.removeItem(leaseKey);}catch{}
 writerOwned=false;
}
function lease(force){
 const current=JSON.parse(localStorage.getItem(leaseKey)||'null');
 if(!force&&current?.id!==token&&current?.until>Date.now())return false;
 localStorage.setItem(leaseKey,JSON.stringify({id:token,until:Date.now()+15000}));
 return JSON.parse(localStorage.getItem(leaseKey))?.id===token;
}
function claimInitial(force=false){
 if(checking||suspended)return;
 const seq=++generation;
 checking=true;
 const finish=granted=>{
  if(seq!==generation)return;
  checking=false;
  try{
   const raw=localStorage.getItem(KEY);
   let latest=null;
   if(raw){try{latest=parseStored(raw);}catch{broken=raw;showFailure('Сохранение повреждено. Оно не будет перезаписано без вашего решения.');return;}}
   if(!granted){if(latest&&!dirty)S=latest;conflict();render();return;}
   if(latest)S=latest;
   expected=latest?.revision??0;
   S.writer=token;writerOwned=true;blocked=false;storageMode='ok';canReclaim=false;saveNotice=null;timeState=null;
   if(writeNow(true)){
    if(force||panel.open)closeModal();
    tick();render();
    if(force)announce('Управление принято. Загружено последнее сохранение.');
   }
  }catch{showFailure('Автосохранение недоступно. Экспортируйте прогресс перед выходом.');}
 };
 const fallback=()=>{if(seq!==generation)return;try{finish(lease(force));}catch{checking=false;showFailure('Автосохранение недоступно.');}};
 if(!locks){fallback();return;}
 try{
  locks.request(lockName,force?{steal:true}:{ifAvailable:true},lock=>{
   if(seq!==generation)return;
   if(!lock){finish(false);return;}
   return new Promise(resolve=>{releaseLock=resolve;finish(true);});
  }).catch(()=>{if(seq!==generation)return;if(checking){checking=false;showFailure('Браузер не разрешил захватить сохранение.');}else conflict();});
 }catch{checking=false;showFailure('Автосохранение недоступно.');}
}
function conflict(){
 releaseWriter();blocked=true;canReclaim=true;storageMode='ok';
 warn('Продолжите с последнего сохранения или выберите игру без записи. Перед сменой вкладки можно скачать копию.',button('Принять управление','takeover')+button('Без автосохранения','memory','ghost')+button('Экспорт','export','ghost'));storageStatus();
 if(panel.open&&modalKind!=='case')showCase();
}
function guard(){
 if(checking){announce('Проверяем сохранение…');return true;}
 if(blocked&&canReclaim){showCase();return true;}
 return false;
}
window.addEventListener('storage',e=>{
 if(e.key!==KEY||!writerOwned||checking||suspended)return;
 try{const raw=localStorage.getItem(KEY);if(!raw||parseStored(raw).writer!==token)conflict();}
 catch{showFailure('Сохранение другой вкладки не удалось прочитать.');}
});
function enterMemory(){
 releaseWriter();blocked=false;storageMode='memory';
 warn('Экспортируйте прогресс перед закрытием страницы.',button('Экспорт','export','ghost')+(canReclaim?button('Принять управление','takeover','ghost'):''));storageStatus();
}
if(!locks)setInterval(()=>{if(writerOwned)try{if(!lease(false))conflict();}catch{showFailure('Не удалось продлить право записи.');}},5000);
function writeNow(force=false){clearTimeout(saveTimer);saveTimer=null;if(storageMode!=='ok'||blocked||!writerOwned){storageStatus();return false;}try{if(!locks&&!lease(false)){conflict();return false;}const old=localStorage.getItem(KEY);if(old){const previous=parseStored(old);if(previous.revision!==expected||(!force&&previous.writer!==token)){conflict();return false;}}else if(expected!==0){conflict();return false;}S.writer=token;S.revision=expected+1;S.updated=Date.now();if(!valid(S))throw Error('Неверное состояние');localStorage.setItem(KEY,JSON.stringify(S));expected=S.revision;dirty=false;saveNotice=null;storageStatus();return true;}catch(e){showFailure('Не получилось записать прогресс. Скачайте резервную копию перед выходом.');return false;}}
function scheduleSave(){dirty=true;storageStatus();clearTimeout(saveTimer);saveTimer=setTimeout(writeNow,270);}
function update(mutator){if(guard())return false;if(blocked)enterMemory();tick();mutator();tick();dirty=true;writeNow();render();return true;}
function snapshot(){tick();return {format:'pyatnov-pilot-save',version:VERSION,savedAt:new Date().toISOString(),state:clone(S)};}
function exportSave(){const data=broken&&storageMode==='blocked'?broken:JSON.stringify(snapshot(),null,2);const objectURL=URL.createObjectURL(new Blob([data],{type:'application/json'}));const a=document.createElement('a');a.href=objectURL;a.download='pyatnov-pilot-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(objectURL),1000);}
function applySettings(){document.documentElement.dataset.reduced=String(!S.settings.motion);document.documentElement.dataset.scale=S.settings.scale;document.documentElement.style.setProperty('--font-scale',({normal:1,large:1.2,largest:2})[S.settings.scale]);}
const photos=[
 {name:'Кадр 01 · витрина',type:'key',x:0,y:0,time:'20:30',description:'Статуэтка сидящего кота в стеклянной витрине. На кончике уха слева на снимке заметен скол; хвост изгибается крючком. Часы в кадре показывают 20:30.'},
 {name:'Кадр 02 · витрина',type:'key',x:100,y:0,time:'21:15',description:'Статуэтка сидящего кота в той же витрине. Оба уха с целыми заострёнными кончиками, хвост прямой, направлен наискось вверх. Часы показывают 21:15.'},
 {name:'Волк у телефона',type:'extra',x:0,y:0,description:'Волк в деловом костюме разговаривает по телефону у стола. Содержания разговора фотография не передаёт.'},
 {name:'Баюн у кассы',type:'extra',x:100,y:0,description:'Баюн в круглых очках считает что-то на калькуляторе.'},
 {name:'Бармен и десерт',type:'extra',x:0,y:100,description:'Феликс Чернов украшает десерт сахарной пудрой.'},
 {name:'После приезда Пятнова',type:'extra',x:100,y:100,description:'Пятнов стряхивает дождь со шляпы рядом с Баюном. Это кадр после приезда детектива, а не во время аукциона.'}
];
function photoArt(i,large=false,overlays=''){const f=photos[i];return '<span class="photo-art '+f.type+(large?' photo-large':'')+'" role="img" aria-label="'+escape(f.description)+'" style="--px:'+f.x+'%;--py:'+f.y+'%">'+(f.time?'<span class="photo-clock clock-'+i+'" aria-hidden="true">'+f.time+'</span>':'')+overlays+'</span>';}
function photoGallery(){return '<p>Алиса разложила снимки. Нажмите на фотографию, чтобы рассмотреть её крупнее.</p><div class="photo-grid">'+photos.slice(0,5).map((f,i)=>'<button type="button" class="photo-tile" data-action="photo-'+i+'">'+photoArt(i)+'<span class="photo-caption">'+escape(f.name)+'</span></button>').join('')+'</div><h3 class="photo-separate">Уже после приезда детектива</h3><div class="photo-grid extra-photo-row"><button type="button" class="photo-tile" data-action="photo-5">'+photoArt(5)+'<span class="photo-caption">'+escape(photos[5].name)+'</span></button></div>';}
let photoReturn=4,reviewScene=null;
function showPhoto(i){
 if(!int(i,photos.length-1)||!S.steps[4].solved){showClues();return;}
 const f=photos[i];openModal(reviewScene===null?'clues':'review-photo',f.name,'E05 · Фотоархив Алисы','<div class="photo-view">'+photoArt(i,true)+'</div><details class="photo-description"><summary>Описание снимка</summary><p>'+escape(f.description)+'</p></details><div class="row space">'+button(photoReturn===7?'К документам Валериана':photoReturn===5?'К сравнению':'К фотографиям',(reviewScene===null?'clue-':'review-doc-')+photoReturn,'ghost')+'<div class="row">'+(i>0?button('Предыдущая','photo-'+(i-1),'ghost'):'')+(i<photos.length-1?button('Следующая','photo-'+(i+1),'ghost'):'')+'</div></div>');
}
// Normalized measured hotspots in the two photographs. No visible borders before discovery.
const compareZones=[
 {ear:[.39,.31,.20,.12],tail:[.56,.45,.13,.24]},
 {ear:[.39,.31,.20,.12],tail:[.56,.47,.14,.22]}
];
let compareView='both';
function hitCompare(i,x,y){
 if(!int(i,1)||!Number.isFinite(x)||!Number.isFinite(y))return '';
 for(const [k,[l,t,w,h]] of Object.entries(compareZones[i]))if(x>=l&&x<=l+w&&y>=t&&y<=t+h)return i+'-'+k;
 return '';
}
function compareFrame(i,p){
 const markers=Object.entries(compareZones[i]).filter(([k])=>p.marks.includes(i+'-'+k)).map(([k,[x,y,w,h]])=>'<span class="compare-marker" aria-hidden="true" style="left:'+(x*100)+'%;top:'+(y*100)+'%;width:'+(w*100)+'%;height:'+(h*100)+'%"><span>✓</span></span>').join('');
 return '<figure class="compare-frame"><figcaption>Кадр 0'+(i+1)+' · '+photos[i].time+'</figcaption><button type="button" class="compare-hit" data-compare-photo="'+i+'" aria-label="Кадр '+(i+1)+'. Нажмите на отличающуюся деталь; для клавиатуры Описание и выбор деталей.">'+photoArt(i,compareView!=='both',markers)+'</button><span class="muted">Отмечено '+p.marks.filter(k=>k.startsWith(i+'-')).length+'/2</span></figure>';
}
function showCompare(message='',textMode=false,focus=''){
 const p=P();if(S.scene!==5||p.phase!=='compare')return;
 const prevScroll=modalKind==='compare'&&panel.open?panel.scrollTop:0;
 const options=[['ear','Уши'],['tail','Хвост'],['bow','Бантик'],['paws','Лапы']];
 const views=[['both','Оба кадра'],['0','Крупно: 01'],['1','Крупно: 02']];
 const content='<p>На каждом снимке отметьте две детали, которые различаются. Сравнивайте фигуры, а не фон или освещение.</p><div class="compare-views">'+views.map(([v,label])=>button(label,'compare-view-'+v,compareView===v?'primary':'ghost')).join('')+'</div><div class="compare-grid '+(compareView==='both'?'':'single')+'">'+(compareView==='both'?compareFrame(0,p)+compareFrame(1,p):compareFrame(Number(compareView),p))+'</div><div class="compare-status" role="status"><strong>Наблюдения: '+p.marks.length+'/4</strong><span>'+escape(message||'')+'</span></div><details class="photo-description" '+(textMode?'open':'')+'><summary>Описание и выбор деталей</summary>'+[0,1].map(i=>'<div class="compare-text"><strong>Кадр 0'+(i+1)+'</strong><p>'+escape(photos[i].description)+'</p><div class="row">'+options.map(([k,label])=>button(label+(p.marks.includes(i+'-'+k)?' ✓':''),'mark-'+i+'-'+k,'ghost')).join('')+'</div></div>').join('')+'</details><div class="row end">'+(p.marks.length===4?button('Зафиксировать наблюдения','finish-compare'):'')+'</div>';
 openModal('compare','Сравнение снимков','Наблюдения детектива',content);
 panel.scrollTop=prevScroll;
 if(focus){const el=$(focus);el?.focus({preventScroll:true});}
}
function selectMark(key,textMode=false,focus=''){
 const p=P();if(S.scene!==5||p.phase!=='compare')return;
 if(!compareKeys.includes(key)){showCompare('Эта деталь не помогает различить фигурки. Сравните их внимательнее.',textMode,focus);return;}
 if(p.marks.includes(key)){showCompare('Эта деталь уже отмечена.',textMode,focus);return;}
 update(()=>p.marks.push(key));showCompare(p.marks.length===4?'Все четыре наблюдения сделаны. Зафиксируйте их.':'Наблюдение добавлено.',textMode,focus);
}
const intervalLabels={before:'До 20:30',between:'Между 20:30 и 21:15',later:'Между 21:15 и 22:00',dark:'Во время минуты темноты'};
function showTimeline(message='',focus=''){
 const p=P();if(S.scene!==6||p.phase!=='timeline')return;
 const prevScroll=modalKind==='timeline'&&panel.open?panel.scrollTop:0;
 const content='<p>Сопоставьте время двух кадров. В первом ещё видны признаки подлинной фигурки, во втором — уже другая фигурка. Когда мог исчезнуть оригинал?</p><div class="timeline-photos">'+[0,1].map(i=>'<figure><figcaption>Кадр 0'+(i+1)+' · '+photos[i].time+'</figcaption>'+photoArt(i)+'</figure>').join('')+'</div><div class="timeline-options">'+intervals.map(k=>button(intervalLabels[k],'interval-'+k,p.interval===k?'primary':'ghost')).join('')+'</div><div class="compare-status" role="status">'+escape(message||(p.interval?'Сравни время последнего снимка подлинника и первого снимка муляжа.':''))+'</div>';
 openModal('timeline','Хронология исчезновения','Часы и последовательность кадров',content);panel.scrollTop=prevScroll;if(focus)$(focus)?.focus({preventScroll:true});
}
function selectInterval(key){
 const p=P();if(S.scene!==6||p.phase!=='timeline'||!intervals.includes(key))return;
 if(key!=='between'){update(()=>p.interval=key);showTimeline('Сравни время последнего снимка подлинника и первого снимка муляжа.','[data-action="interval-'+key+'"]');return;}
 update(()=>{p.interval=key;p.phase='evidence';});showClue(6);
}
function showSuspect(message=''){
 const p=P();if(S.scene!==6||p.phase!=='suspect')return;
 openModal('suspect','Кто под подозрением сейчас?','Личная заметка Пятнова','<p>Запишите свою временную версию. Можно назвать персонажа, нескольких персонажей или указать, что данных пока недостаточно. Ответ не оценивается и не влияет на продолжение.</p><label for="suspect-note">Ваша версия</label><textarea id="suspect-note" maxlength="400" rows="4" placeholder="Мои подозрения и почему…">'+escape(p.note)+'</textarea><div class="compare-status" role="status">'+escape(message)+'</div><div class="row space">'+button('Пропустить','skip-suspect','ghost')+button('Сохранить заметку','save-suspect')+'</div>');
 $('#suspect-note').addEventListener('input',()=>{if(guard())return;if(blocked)enterMemory();p.note=$('#suspect-note').value.slice(0,400);scheduleSave();});
}
function finishSuspect(save){
 const p=P();if(S.scene!==6||p.phase!=='suspect')return;
 if(save){const v=($('#suspect-note')?.value??p.note).slice(0,400).trim();if(!v){showSuspect('Можно написать версию или пропустить заметку.');return;}update(()=>{p.note=v;p.noteState='saved';p.finished=true;p.phase='completed';});}
 else update(()=>{p.note='';p.noteState='skipped';p.finished=true;p.phase='completed';});
 closeModal();
}
function catalogDocuments(){return '<div class="catalog-docs"><article class="doc-paper catalog-page"><div class="doc-head">Открытый музейный каталог</div><h3>«Граф Тушёвский»</h3><dl><dt>Материал</dt><dd>Фарфор</dd><dt>Особые признаки</dt><dd>Скол кончика левого уха, изогнутый крючком хвост</dd><dt>Клеймо на основании</dt><dd>МТ · инв. № 174</dd><dt>Статус</dt><dd>Утрачен после давнего наводнения</dd></dl><div class="catalog-stamp" aria-label="Запись клейма: МТ, номер 174"><span>МТ</span><strong>174</strong></div><p class="muted">Условная запись клейма по каталогу, не фотография основания.</p></article><article class="doc-paper catalog-letter"><div class="doc-head">Письмо из бумаг Валериана</div><h3>Предварительная экспертиза</h3><p>«Валериан, при осмотре лота обнаружила скол левого уха и хвост с характерным изгибом. На основании — клеймо МТ, инвентарный номер 174. Прошу приостановить продажу до выяснения происхождения предмета».</p><p><strong>Полина Вершинина</strong><br><span class="muted">Реставратор · за пять дней до торгов</span></p><div class="receipt-mark">Получено аукционным домом · Валериан Серый<br>За пять дней до торгов</div></article></div>';}
const catalogQuestions=[
 {id:'chip',title:'Какой дефект совпадает в обоих документах?',choices:[['left','Скол левого уха'],['right','Скол правого уха'],['base','Трещина у основания']],answer:'left'},
 {id:'stamp',title:'Какая запись клейма совпадает?',choices:[['147','МТ · 147'],['174','МТ · 174'],['tm','ТМ · 174']],answer:'174'}
];
function showCatalog(message='',focus=''){
 const p=P();if(S.scene!==8||p.phase!=='catalog')return;
 const prevScroll=modalKind==='catalog'&&panel.open?panel.scrollTop:0;
 const questions=catalogQuestions.map(q=>'<fieldset class="catalog-question"><legend>'+escape(q.title)+'</legend><div class="catalog-options">'+q.choices.map(([v,t])=>button(t+(p.catalogMarks.includes(q.id)&&v===q.answer?' ✓':''),'catalog-'+q.id+'-'+v,p.catalogMarks.includes(q.id)&&v===q.answer?'primary':'ghost')).join('')+'</div></fieldset>').join('');
 openModal('catalog','Сверка музейной записи','Каталог и письмо','<p>Прочитайте оба документа и отметьте два совпадающих признака. Фотографии из E05 показывают форму фигурки, но не её основание.</p>'+catalogDocuments()+questions+'<div class="compare-status" role="status"><strong>Совпадения: '+p.catalogMarks.length+'/2</strong><span>'+escape(message)+'</span></div><div class="row end">'+(p.catalogMarks.length===2?button('Зафиксировать совпадения','finish-catalog'):'')+'</div>');
 panel.scrollTop=prevScroll;if(focus)$(focus)?.focus({preventScroll:true});
}
function chooseCatalog(key,value){
 const p=P(),q=catalogQuestions.find(q=>q.id===key);if(S.scene!==8||p.phase!=='catalog'||!q||!q.choices.some(([v])=>v===value))return;
 const focus='[data-action="catalog-'+key+'-'+value+'"]';
 if(value!==q.answer){showCatalog('Сверьте формулировку в каталоге и письме ещё раз.',focus);return;}
 if(p.catalogMarks.includes(key)){showCatalog('Это совпадение уже отмечено.',focus);return;}
 update(()=>p.catalogMarks.push(key));showCatalog(p.catalogMarks.length===2?'Оба совпадения найдены. Зафиксируйте их.':'Совпадение отмечено.',focus);
}
const keyTitles={keys:'Журнал ключей',reserve:'Резервный конверт',cloak:'Журнал гардероба',witness:'Свидетельство Алисы'};
function keyDocument(k){
 if(k==='keys')return '<article class="doc-paper"><div class="doc-head">Журнал ключей · кафе</div><h3>Два ключа от витрины</h3><dl><dt>20:30</dt><dd>Баюн запер витрину.</dd><dt>После закрытия</dt><dd>Рабочий ключ выдан Полине Вершининой для предпродажного осмотра.</dd><dt>После включения света</dt><dd>Рабочий ключ возвращён Баюну.</dd></dl><p>Другой ключ — резервный. Запись выдачи подтверждает право доступа, не непрерывное владение.</p></article>';
 if(k==='reserve')return '<article class="doc-paper"><div class="doc-head">Осмотр резервного ключа</div><h3>Запечатанный конверт</h3><div class="envelope-evidence" role="img" aria-label="Закрытый бумажный конверт с целой печатью на клапане"><div class="envelope-flap"></div><span class="envelope-seal">К</span></div><p>Резервный ключ хранится в конверте. Печать цела; видимых следов вскрытия нет.</p><p class="muted">Это наблюдение, не доказательство отсутствия всех других способов доступа.</p></article>';
 if(k==='cloak')return '<article class="doc-paper"><div class="doc-head">Журнал гардероба</div><h3>Футляр Полины</h3><dl><dt>21:10</dt><dd>Футляр сдан в гардероб.</dd><dt>21:59</dt><dd>Футляр выдан Полине по номерку. Других выдач между этими отметками нет.</dd><dt>После включения света</dt><dd>Футляр снова сдан в гардероб.</dd></dl><p>Доступ в закрытую зону хранения имеет Алиса. Журнал фиксирует перемещения футляра, но не его содержимое.</p></article>';
 return '<article class="doc-paper"><div class="doc-head">Свидетельство · Алиса</div><h3>Видела и слышала</h3><dl><dt>21:10</dt><dd>Алиса видела Полину с футляром у витрины. Рабочий ключ был закреплён на браслете Полины. Затем Алиса приняла футляр.</dd><dt>21:59</dt><dd>При выдаче футляра Алиса снова видела ключ на её браслете.</dd><dt>В темноте</dt><dd>Алиса слышала щелчок замка из зоны витрины, но не могла визуально определить, кто там находился.</dd><dt>После света</dt><dd>Алиса видела возврат футляра и рабочего ключа.</dd></dl><p class="muted">Алиса не наблюдала ключ непрерывно и не видела, кто открыл витрину в темноте.</p></article>';
}
function showKeyReview(k='',message=''){
 const p=P();if(S.scene!==9||p.phase!=='keyReview')return;
 if(keyReviewKeys.includes(k)&&!p.keyReviewed.includes(k))update(()=>p.keyReviewed.push(k));
 const content='<p>Изучите все четыре материала. Отметки сохраняются автоматически.</p><div class="review-grid">'+keyReviewKeys.map(x=>button(keyTitles[x]+(p.keyReviewed.includes(x)?' ✓':''),'review-key-'+x,k===x?'primary':'ghost')).join('')+'</div>'+(k?keyDocument(k):'<p class="muted">Выберите документ для осмотра.</p>')+'<div class="compare-status" role="status"><strong>Изучено: '+p.keyReviewed.length+'/4</strong><span>'+escape(message)+'</span></div><div class="row end">'+(p.keyReviewed.length===4?button('Зафиксировать материалы','finish-key-review'):'')+'</div>';
 openModal('key-review','Документы и наблюдения','Улика E10 · сбор материалов',content);
 if(k)$('[data-action="review-key-'+k+'"]')?.focus({preventScroll:true});
}
const challengeStatements=[
 ['conflict','На снимке 21:15 уже другая фигурка. Поэтому утверждение о подлиннике в 21:30 не подтверждается. Документы показывают возможность доступа, но не доказывают, что Полина не открывала витрину.'],
 ['no-access','Журнал гардероба доказывает, что в 21:30 Полина не могла открывать витрину.'],
 ['guilty','Рабочий ключ и футляр сами по себе доказывают, кто совершил подмену.']
];
const clueChoice=(i,selected,prefix)=>'<button type="button" class="clue-choice '+(selected?'chosen':'')+'" aria-pressed="'+selected+'" data-action="'+prefix+i+'"><span class="choice-symbol" aria-hidden="true">'+(selected?'✓':'○')+'</span><span><strong>'+eid(i)+'</strong><span>'+escape(specs[i].clue)+'</span></span></button>';
function showChallenge(message='',focus=''){
 const p=P();if(S.scene!==9||p.phase!=='challenge')return;
 const prevScroll=modalKind==='challenge'&&panel.open?panel.scrollTop:0;
 const cards=S.steps.slice(0,10).map((v,i)=>isClue(v,i)?clueChoice(i,p.challengeCards.includes(i),'challenge-card-'):'').join('');
 const choices=challengeStatements.map(([k,t])=>'<button type="button" class="statement-choice '+(p.challengeConclusion===k?'chosen':'')+'" aria-pressed="'+(p.challengeConclusion===k)+'" data-action="challenge-conclusion-'+k+'">'+escape(t)+'</button>').join('');
 openModal('challenge','Проверка показаний Полины','Предъявите материалы дела','<blockquote class="statement-quote">«В половине десятого я открывала витрину и проверяла подлинник. После этого витрину не трогала».</blockquote><h3>Какие улики нужно предъявить?</h3><p>Выберите материалы, которые вместе позволяют проверить, какая фигурка была в витрине, когда исчез оригинал и как Полина могла получить доступ.</p><div class="clue-choice-grid">'+cards+'</div><h3>Какой вывод следует из этих улик?</h3><div class="statement-options">'+choices+'</div><div class="compare-status" role="status">'+escape(message)+'</div><div class="row space">'+button('Перечитать улики','all-clues','ghost')+button('Предъявить и проверить','check-challenge')+'</div>');
 panel.scrollTop=prevScroll;if(focus)$(focus)?.focus({preventScroll:true});
}
function toggleChallenge(i){const p=P();if(S.scene!==9||p.phase!=='challenge'||!int(i,9)||!isClue(S.steps[i],i))return;update(()=>{if(p.challengeCards.includes(i))p.challengeCards=p.challengeCards.filter(k=>k!==i);else p.challengeCards.push(i);});showChallenge('','[data-action="challenge-card-'+i+'"]');}
function chooseChallenge(k){const p=P();if(S.scene!==9||p.phase!=='challenge'||!challengeOptions.includes(k))return;update(()=>p.challengeConclusion=k);showChallenge('','[data-action="challenge-conclusion-'+k+'"]');}
function checkChallenge(){const p=P();if(S.scene!==9||p.phase!=='challenge')return;
 if(p.challengeCards.some(i=>![4,5,6,9].includes(i))){showChallenge('Некоторые выбранные материалы не проверяют это показание. Уберите лишние и подумайте, какие подтверждают различие фигурок, время и доступ.');return;}
 if(!p.challengeCards.some(i=>i===4||i===5)){showChallenge('Нужен снимок или сравнение, на котором заметно различие фигурок.');return;}
 if(!p.challengeCards.includes(6)){showChallenge('Нужна установленная хронология исчезновения оригинала.');return;}
 if(!p.challengeCards.includes(9)){showChallenge('Нужны сведения о ключах и перемещениях футляра.');return;}
 if(!p.challengeConclusion){showChallenge('Выберите вывод на основе этих сведений.');return;}
 if(!challengeCorrect(p)){showChallenge('Документы не показывают все действия Полины. Сравните её утверждение о подлиннике с фотографией 21:15 и не стройте вывод только по ключу.');return;}
 update(()=>{p.challengeDone=true;p.phase='postline';});closeModal();
}
function casePhoto(){const src=$('#case-contents-source')?.getAttribute?.('src')||'';const encoded=escape(src);return '<figure class="case-photo"><img src="'+encoded+'" alt="В открытом футляре две фигурки: у левой сколот кончик левого уха, хвост загнут крючком; у правой оба уха целы, хвост прямой."><div class="case-photo-labels"><span>А · слева</span><span>Б · справа</span></div><figcaption>Снимок содержимого футляра после добровольного открытия при свидетелях.</figcaption></figure><details class="photo-description"><summary>Рассмотреть фигурки крупнее</summary><div class="case-crop-grid"><figure><div class="case-crop crop-a"><img src="'+encoded+'" alt="Фигурка А: скол левого уха и изогнутый хвост"></div><figcaption>Фигурка А</figcaption></figure><figure><div class="case-crop crop-b"><img src="'+encoded+'" alt="Фигурка Б: целые уши и прямой хвост"></div><figcaption>Фигурка Б</figcaption></figure></div></details><details class="photo-description"><summary>Описание снимка</summary><p>Фигурка А: кончик левого уха сколот, хвост изгибается крючком. Фигурка Б: целые заострённые уши, хвост прямой и направлен вверх.</p></details>';}
function showCaseRequest(){
 const p=P();if(S.scene!==10||p.phase!=='caseRequest')return;
 const bundle=S.steps[9].challengeCards;
 openModal('case-request','Просьба об осмотре','Ранее предъявленные материалы','<p>Пятнов показывает Полине уже проверенные улики. Он не вправе открывать чужой футляр без согласия.</p><div class="panel-card">'+bundle.map(i=>'<div class="case-clue"><strong>'+eid(i)+'</strong> · '+escape(specs[i].clue)+'</div>').join('')+'</div><p>«Полина, вы готовы открыть футляр при свидетелях?»</p><div class="row end">'+button('Попросить разрешение','request-consent')+'</div>');
}
function baseEntry(k){return k==='a'?'<div class="base-entry"><strong>Фигурка А · запись осмотра основания</strong><div class="catalog-stamp"><span>МТ</span><strong>174</strong></div><p>Читается клеймо «МТ», номер 174.</p></div>':'<div class="base-entry"><strong>Фигурка Б · запись осмотра основания</strong><div class="blank-base" aria-label="Нет совпадающего музейного клейма">—</div><p>Клейма «МТ · 174» нет.</p></div>';}
const caseQuestions=[['ear','У какой фигурки сколот кончик левого уха?'],['tail','У какой фигурки хвост загнут крючком?'],['stamp','У какой фигурки совпадает клеймо и номер?']];
function showCaseInspection(message='',focus=''){
 const p=P();if(S.scene!==10||p.phase!=='caseExamine')return;
 const prevScroll=modalKind==='case-examine'&&panel.open?panel.scrollTop:0;
 const baseCards=caseBaseKeys.map(k=>'<div class="base-inspect">'+button('Осмотреть основание '+(k==='a'?'А':'Б')+(p.caseBases.includes(k)?' ✓':''),'case-base-'+k,p.caseBases.includes(k)?'primary':'ghost')+(p.caseBases.includes(k)?baseEntry(k):'')+'</div>').join('');
 const questions=caseQuestions.map(([k,t])=>'<fieldset class="catalog-question"><legend>'+escape(t)+'</legend><div class="catalog-options">'+['a','b'].map(v=>button('Фигурка '+(v==='a'?'А':'Б')+(p.caseMarks.includes(k)&&v==='a'?' ✓':''),'case-mark-'+k+'-'+v,p.caseMarks.includes(k)&&v==='a'?'primary':'ghost')).join('')+'</div></fieldset>').join('');
 openModal('case-examine','Осмотр футляра','При Полине, Баюне и Алисе','<p>Полина сама открыла футляр. Сравните обе фигурки со сведениями каталога E09.</p>'+casePhoto()+'<div class="panel-card"><h3>Запись музейного каталога</h3><p>Скол кончика левого уха, хвост загнут крючком, на основании клеймо «МТ», номер 174.</p></div><h3>Осмотр основания</h3><div class="base-grid">'+baseCards+'</div><p class="muted">Запись читаемого клейма в протоколе — не надпись, добавленная на фотографию.</p>'+questions+'<div class="compare-status" role="status"><strong>Совпадения: '+p.caseMarks.length+'/3</strong><span>'+escape(message)+'</span></div><div class="row end">'+(p.caseMarks.length===3&&p.caseBases.length===2?button('Сохранить протокол осмотра','finish-case-examine'):'')+'</div>');
 panel.scrollTop=prevScroll;if(focus)$(focus)?.focus({preventScroll:true});
}
function inspectBase(k){const p=P();if(S.scene!==10||p.phase!=='caseExamine'||!caseBaseKeys.includes(k))return;if(!p.caseBases.includes(k))update(()=>p.caseBases.push(k));showCaseInspection('','[data-action="case-base-'+k+'"]');}
function markCase(k,v){const p=P();if(S.scene!==10||p.phase!=='caseExamine'||!caseMarkKeys.includes(k)||!caseBaseKeys.includes(v))return;
 const focus='[data-action="case-mark-'+k+'-'+v+'"]';
 if(k==='stamp'&&p.caseBases.length!==2){showCaseInspection('Сначала осмотрите основания обеих фигурок.',focus);return;}
 if(v!=='a'){showCaseInspection('Сопоставьте признак с музейной записью ещё раз.',focus);return;}
 if(p.caseMarks.includes(k)){showCaseInspection('Это совпадение уже отмечено.',focus);return;}
 update(()=>p.caseMarks.push(k));showCaseInspection(p.caseMarks.length===3?'Все три признака сопоставлены.':'Совпадение отмечено.',focus);
}
const verdictCardCount=p=>p.verdictRows.filter((r,i)=>p.verdictChecked.includes(i)&&evaluateVerdict(i,r).status==='ok').length;
function verdictSummary(p){return '<div class="verdict-summary">'+boardSpec.map((b,i)=>{const r=p.verdictRows[i],proof=supportingCards(i,r),extra=r.cards.filter(k=>!proof.includes(k));return '<article class="panel-card"><div class="verdict-summary-head"><strong>'+escape(b.title)+'</strong><span>✓ Обосновано</span></div><p>'+escape(b.options.find(([k])=>k===r.value)?.[1]||'')+'</p><div class="verdict-eids">'+proof.map(k=>'<span>'+eid(k)+'</span>').join('')+'</div>'+(extra.length?'<p class="muted verdict-extra">Дополнительно отмечены, не требовались: '+extra.map(eid).join(', ')+'</p>':'')+'</article>';}).join('')+'</div>';}
function showVerdict(message='',focus='',keepScroll=true){
 const p=S.steps[11];if(S.scene!==11||p.phase!=='verdict')return;
 const prevScroll=keepScroll&&modalKind==='verdict'&&panel.open?panel.scrollTop:0;
 const i=p.verdictIndex,r=p.verdictRows[i],b=boardSpec[i],checked=p.verdictChecked.includes(i),result=checked?evaluateVerdict(i,r):null;
 const tabs=boardSpec.map((q,j)=>{let status=p.verdictChecked.includes(j)?evaluateVerdict(j,p.verdictRows[j]).status:'';return '<button type="button" class="verdict-tab '+(j===i?'current':'')+'" aria-pressed="'+(j===i)+'" data-action="verdict-tab-'+j+'"><span>'+escape(q.title)+'</span><small>'+({'ok':'✓ Обосновано','wrong':'↺ Уточнить','incomplete':'… Дополнить'}[status]||'Не проверено')+'</small></button>';}).join('');
 const choices=b.options.map(([k,t])=>'<button type="button" class="statement-choice '+(r.value===k?'chosen':'')+'" aria-pressed="'+(r.value===k)+'" data-action="verdict-value-'+k+'"><span class="choice-symbol" aria-hidden="true">'+(r.value===k?'●':'○')+'</span><span>'+escape(t)+'</span></button>').join('');
 const cards=S.steps.slice(0,11).map((v,j)=>isClue(v,j)?'<div class="verdict-card">'+clueChoice(j,r.cards.includes(j),'verdict-card-')+button('Читать '+eid(j),'verdict-read-'+j,'ghost')+'</div>':'').join('');
 const feedback=result?'<div class="verdict-feedback '+result.status+'" role="status"><strong>'+({'ok':'✓ Вывод обоснован','wrong':'↺ Пересмотрите вывод','incomplete':'… Дополните доказательства'}[result.status])+'</strong><p>'+escape(result.message)+'</p></div>':'';
 openModal('verdict','Доска расследования','Итоговая версия Пятнова','<div class="verdict-overview"><strong>Обосновано '+verdictCardCount(p)+'/5</strong><span>Выводы можно исправлять. Улики E01–E11 доступны без повторных задач.</span></div><div class="verdict-tabs">'+tabs+'</div>'+(message?'<p class="verdict-message" role="status">'+escape(message)+'</p>':'')+'<section class="verdict-block"><h3>'+escape(b.question)+'</h3><div class="statement-options">'+choices+'</div>'+feedback+'<h3>Подтверждающие улики</h3><p class="muted">Отметьте достаточно материалов для этого вывода. Дополнительные карточки не заменяют необходимых.</p><div class="verdict-card-grid">'+cards+'</div></section><div class="verdict-actions">'+button('Проверить этот вывод','verdict-check-one','ghost')+(i<4?button('Следующий вывод','verdict-next','ghost'):'')+button('Проверить всю версию','verdict-check-all')+'</div>');
 panel.scrollTop=prevScroll;if(focus)$(focus)?.focus({preventScroll:true});
}
function boardUpdate(mutator,focus='',keepScroll=true){const p=P();if(S.scene!==11||p.phase!=='verdict')return;update(()=>mutator(p));showVerdict('',focus,keepScroll);}
function changeVerdict(i){if(!int(i,4))return;boardUpdate(p=>p.verdictIndex=i,'[data-action="verdict-tab-'+i+'"]',false);}
function setVerdictValue(value){const p=P();if(S.scene!==11||p.phase!=='verdict'||!boardSpec[p.verdictIndex].options.some(([v])=>v===value))return;boardUpdate(p=>{const i=p.verdictIndex;p.verdictRows[i].value=value;p.verdictChecked=p.verdictChecked.filter(k=>k!==i);},'[data-action="verdict-value-'+value+'"]');}
function toggleVerdictCard(card){if(!int(card,10)||!isClue(S.steps[card],card))return;boardUpdate(p=>{const i=p.verdictIndex,r=p.verdictRows[i];if(r.cards.includes(card))r.cards=r.cards.filter(k=>k!==card);else r.cards.push(card);p.verdictChecked=p.verdictChecked.filter(k=>k!==i);},'[data-action="verdict-card-'+card+'"]');}
function checkVerdict(all){const p=P();if(S.scene!==11||p.phase!=='verdict')return;
 if(!all){update(()=>{if(!p.verdictChecked.includes(p.verdictIndex))p.verdictChecked.push(p.verdictIndex);});showVerdict('','[data-action="verdict-check-one"]');return;}
 const bad=p.verdictRows.findIndex((r,i)=>evaluateVerdict(i,r).status!=='ok');
 if(bad!==-1){update(()=>{p.verdictChecked=[0,1,2,3,4];p.verdictIndex=bad;});showVerdict('Версия ещё не завершена. Исправьте отмеченные выводы; правильные не сбрасываются.','[data-action="verdict-tab-'+bad+'"]',false);return;}
 update(()=>{p.verdictChecked=[0,1,2,3,4];p.verdictDone=true;p.phase='completed';p.finished=true;});closeModal();announce('Все пять выводов обоснованы. Версия сохранена.');
}
function replayFinal(){if(!S.steps[12].finished)return;const f=specs[12];openModal('final-replay','Финал','Дело раскрыто',f.lines.map(([who,text])=>'<div class="history-entry"><strong>'+escape(who)+'</strong><p>'+escape(text)+'</p></div>').join('')+'<div class="history-entry inner"><strong>Мысли Пятнова</strong><p>'+escape(f.thought)+'</p></div><div class="row end">'+button('Итоги занятия','report','ghost')+'</div>');}
function showFinalVersion(){const p=S.steps[11];if(!p.verdictDone)return;openModal('final-version','Итоговая версия','Пять обоснованных выводов',verdictSummary(p)+'<div class="row end">'+button('Все улики','all-clues','ghost')+'</div>');}
function resumePuzzle(phase){if(phase==='compare')showCompare();else if(phase==='timeline')showTimeline();else if(phase==='suspect')showSuspect();else if(phase==='catalog')showCatalog();else if(phase==='keyReview')showKeyReview();else if(phase==='challenge')showChallenge();else if(phase==='caseRequest')showCaseRequest();else if(phase==='caseExamine')showCaseInspection();else if(phase==='verdict')showVerdict();else return false;return true;}
function docs(i){
 if(i===0)return '<div class="evidence-docs"><article class="doc-paper"><div class="doc-head">Каталожная карточка</div><h3>«Граф Тушёвский»</h3><dl><dt>Лот</dt><dd>Фарфоровая статуэтка кота</dd><dt>Место торгов</dt><dd>Кафе «Котофей»</dd></dl><p>Карточка лота, полученная от Баюна.</p></article><article class="doc-paper"><div class="doc-head">Программа торгов</div><h3>Благотворительный вечер</h3><dl><dt>20:00</dt><dd>Начало вечера.</dd><dt>22:00</dt><dd>Традиционная минута темноты.</dd><dt>После минуты темноты</dt><dd>Торги по главному лоту и передача покупателю.</dd></dl><p>Часть выручки — владельцу, часть — на благотворительность.</p></article></div>';
 if(i===1)return '<article class="doc-paper"><div class="doc-head">Протокол осмотра · Витрина</div><h3>Пустой подиум</h3><dl><dt>Стекло и корпус</dt><dd>Видимых повреждений не обнаружено.</dd><dt>Замок</dt><dd>Цел, явных следов взлома нет.</dd><dt>Сообщение Баюна</dt><dd>Пустая витрина обнаружена после традиционной минуты темноты.</dd></dl><p>Штатный доступ вероятен. Осмотр сам по себе не исключает других способов открытия.</p></article>';
 if(i===2)return '<article class="doc-paper receipt"><div class="doc-head">Архивная квитанция</div><h3>Старые аукционные торги</h3><dl><dt>Покупатель</dt><dd>Баюн</dd><dt>Предмет</dt><dd>Фарфоровая статуэтка кота «Граф Тушёвский»</dd><dt>Основание</dt><dd>Покупка на аукционе</dd></dl><p>Баюн признаёт финансовые трудности. Условия нового благотворительного аукциона предусматривают согласованные доли владельцу и благотворительности.</p></article><p class="muted">Квитанция объясняет, как вещь оказалась у Баюна, но сама по себе не устанавливает законность её первоначального происхождения.</p>';
 if(i===3)return '<div class="evidence-docs"><article class="doc-paper"><div class="doc-head">Осмотр · барная стойка</div><h3>Сахарная пудра</h3><p>Феликс Чернов предъявил упаковку сахарной пудры. Он объяснил, что использовал её для украшения десертов.</p><p>Белый порошок на стойке соответствует этому объяснению.</p></article><article class="doc-paper"><div class="doc-head">Журнал диммера</div><h3>Запланированное выключение</h3><dl><dt>Время</dt><dd>22:00</dd><dt>Длительность</dt><dd>Одна минута</dd><dt>Настройка</dt><dd>Сделана Феликсом Черновым заранее, для традиционной минуты темноты.</dd></dl></article></div><article class="doc-paper"><div class="doc-head">Свидетельство · Алиса</div><p>Алиса видела бармена у стойки непосредственно до отключения и после включения света. В темноте она не могла наблюдать за ним всё время.</p><p class="muted">Пудра и диммер получили объяснение; это не непрерывное алиби и не доказательство чьей-либо виновности.</p></article>';
 if(i===4)return photoGallery();
 if(i===5)return '<article class="doc-paper"><div class="doc-head">Протокол сравнительного осмотра</div><h3>Две фигурки</h3><div class="photo-evidence-pair">'+photoArt(0)+photoArt(1)+'</div><dl><dt>Кадр 01 · 20:30</dt><dd>Скол кончика уха, хвост загнут крючком.</dd><dt>Кадр 02 · 21:15</dt><dd>Ухо целое, хвост прямой.</dd></dl><p>Фигурки не совпадают. Значит, подмена произошла до традиционной минуты темноты.</p><p class="muted">Это вывод о различии предметов, а не доказательство чьей-либо виновности.</p></article><div class="row">'+button('Увеличить кадр 01','photo-0','ghost')+button('Увеличить кадр 02','photo-1','ghost')+'</div>';
 if(i===6)return '<article class="doc-paper"><div class="doc-head">Хронология по фотоархиву</div><h3>20:30 — 21:15</h3><dl><dt>20:30</dt><dd>Последний снимок, на котором заметны признаки подлинника.</dd><dt>21:15</dt><dd>Первый снимок, на котором видна другая фигурка.</dd><dt>22:00</dt><dd>Традиционная минута темноты (E01, E04).</dd></dl><p>Оригинал исчез в промежутке между 20:30 и 21:15, раньше выключения света. Точная минута и виновник пока не установлены.</p></article>';
 if(i===7)return '<div class="evidence-docs"><article class="doc-paper"><div class="doc-head">Документы частной сделки</div><h3>Признание Валериана</h3><p>Аукционер признал: заранее договорился с покупателем о частной сделке. У него есть долги, поэтому он рассчитывал на успешную продажу.</p><p>Телефонный разговор на фотографии Алисы относился к деловым переговорам.</p><div class="auction-photo"><button type="button" class="photo-tile" data-action="photo-2">'+photoArt(2)+'<span class="photo-caption">Снимок Алисы · деловой звонок</span></button></div></article><article class="doc-paper"><div class="doc-head">Страховой полис</div><h3>Страхование главного лота</h3><dl><dt>Страхователь</dt><dd>Аукционный дом</dd><dt>Выгодоприобретатель</dt><dd>Владелец лота</dd><dt>Условия</dt><dd>Требуется подтверждение страхового случая, выплата не гарантирована.</dd></dl><p>Полис не означает, что Валериан получит деньги при исчезновении лота.</p></article></div><article class="doc-paper"><div class="doc-head">Свидетельство · Алиса</div><h3>Наблюдения в кафе</h3><dl><dt>20:30–21:15</dt><dd>В отдельные моменты Алиса видела Валериана у аукционного стола, а Баюна — у кассы. Главный лот ещё не выставлялся.</dd><dt>Непосредственно до и после 22:00</dt><dd>Алиса видела обоих. В темноте никого из них визуально не наблюдала.</dd></dl><p class="muted">Программа торгов не подтверждает непрерывного присутствия. Наблюдения и долги не доказывают причастность или непричастность ни одного из них.</p></article>';
 if(i===8)return catalogDocuments()+'<article class="doc-paper"><div class="doc-head">Протокол сверки</div><h3>Два совпадения</h3><dl><dt>Скол</dt><dd>Левое ухо</dd><dt>Клеймо и номер</dt><dd>МТ · 174</dd></dl><p>Описание соответствует утраченной музейной вещи. Отметка подтверждает получение Валерианом предупреждения до торгов.</p><p class="muted">Происхождение пока требует официальной экспертизы. Факт предупреждения не устанавливает, кто подменил фигурку.</p></article>';
 if(i===9)return '<div class="evidence-docs">'+keyReviewKeys.map(keyDocument).join('')+'</div><p class="muted">Материалы показывают возможность доступа и перемещения футляра, но не подтверждают его содержимое или конкретное действие в темноте.</p>';
 if(i===10)return '<article class="doc-paper"><div class="doc-head">Протокол добровольного осмотра · при свидетелях</div><h3>Содержимое двух отделений</h3>'+casePhoto()+'<dl><dt>Фигурка А</dt><dd>Скол кончика левого уха, хвост загнут крючком, клеймо «МТ · 174» совпадает с записью в музейном каталоге E09.</dd><dt>Фигурка Б</dt><dd>Целые уши, прямой хвост, совпадающего клейма и номера нет.</dd></dl><div class="base-grid">'+baseEntry('a')+baseEntry('b')+'</div><p>Обе фигурки находятся в двух отделениях футляра Полины. С учётом фотографий, записей и каталога это вещественное подтверждение для итоговой версии. Окончательная атрибуция — после официальной экспертизы.</p></article>';
 if(i===11)return '<article class="doc-paper"><div class="doc-head">Сводка · папка расследования</div><h3>Материалы E01–E11</h3><p>Все материалы собраны. Сводка организует улики, но сама не является новым самостоятельным доказательством.</p>'+S.steps.slice(0,11).map((q,j)=>isClue(q,j)?'<div class="row space case-clue"><span>'+eid(j)+' · '+escape(specs[j].clue)+'</span>'+button('Открыть','clue-'+j,'ghost')+'</div>':'').join('')+'</article>'+(S.steps[11].verdictDone?verdictSummary(S.steps[11]):'<p class="muted">Итоговую версию ещё предстоит обосновать самостоятельно.</p>');
 return '';
}
function render(){
 const p=P(),s=spec(),hadAdvanceFocus=document.activeElement?.classList?.contains('scene-advance');
 applySettings();ambience?.setLocation(inOffice(reviewScene??S.scene)?'office':'cafe');const scene=$('#scene');scene.dataset.location=inOffice(S.scene)?'office':'cafe';scene.dataset.zone=S.scene===3?'bar':S.scene===4?'cloak':S.scene===0?'office':S.scene===7?'auction':S.scene===9?'key':S.scene===10?'case':S.scene===12?'finale':inOffice(S.scene)?'study':'hall';scene.dataset.talking=String(S.scene===0&&p.phase==='dialogue');scene.dataset.speaker=p.phase==='dialogue'?s.lines[p.line][0]:'';
 scene.setAttribute('aria-label',s.place);$('#location-name').textContent=s.place;$('#phase-label').textContent='Сцена '+(S.scene+1)+' из 13';$('#clue-count').textContent=String(clueCount());$('#step-status').textContent='Задания '+solvedCount()+'/12';$('#stage-label').textContent=s.title;storageStatus();
 let inner='';
 if(p.phase==='ring')inner='<div class="scene-card scene-advance" role="button" tabindex="0" data-action="answer-call" title="Начать разговор"><div class="phone-badge"><div class="phone-icon" aria-hidden="true">☎</div><div><div class="eyebrow">Входящий звонок</div><h1>Баюн</h1></div></div><p>Телефон нарушает тишину кабинета.</p></div>';
 if(p.phase==='dialogue'){const [speaker,line,via]=s.lines[p.line];inner='<div class="speech scene-advance" role="button" tabindex="0" data-action="next-line" title="Следующая реплика" data-speaker="'+escape(speaker)+'"><div class="speaker">'+escape(speaker)+(via?'<small>'+escape(via)+'</small>':'')+'</div><p>'+escape(line)+'</p></div>';}
 if(p.phase==='postline')inner='<div class="speech scene-advance" role="button" tabindex="0" data-action="after-postline" title="Продолжить" data-speaker="'+escape(s.postSpeaker||'Пятнов')+'"><div class="speaker">'+escape(s.postSpeaker||'Пятнов')+'</div><p>'+escape(s.postline)+'</p></div>';
 if(p.phase==='thought')inner='<div class="thought scene-advance" role="button" tabindex="0" data-action="after-thought" title="Продолжить"><div class="thought-label">Мысли Пятнова</div><p>'+escape(s.thought)+'</p></div>';
 if(p.phase==='inspect')inner='<div class="scene-card"><span class="eyebrow">Осмотр витрины</span><h2>Проверить место исчезновения</h2><p>Осмотрите подиум, замок и восстановите момент отключения света.</p>'+button('Осмотреть витрину · '+p.inspected.length+'/3','inspect')+'</div>';
 if(p.phase==='compare')inner='<div class="scene-card"><span class="eyebrow">Фотоархив · сравнение</span><h2>Две фигурки</h2><p>Найдите отличающиеся детали на обоих снимках.</p>'+button('Сравнить фотографии · '+p.marks.length+'/4','compare-open')+'</div>';
 if(p.phase==='timeline')inner='<div class="scene-card"><span class="eyebrow">Хронология</span><h2>Когда исчез оригинал?</h2><p>Сопоставьте часы и выберите временной интервал.</p>'+button('Восстановить время','timeline-open')+'</div>';
 if(p.phase==='suspect')inner='<div class="scene-card"><span class="eyebrow">Блокнот</span><h2>Временная версия</h2><p>Кого вы подозреваете сейчас? Можно пропустить.</p>'+button('Открыть заметку','suspect-open')+'</div>';
 if(p.phase==='catalog')inner='<div class="scene-card"><span class="eyebrow">Музейный каталог</span><h2>Сверить документы</h2><p>Найдите совпадения в описании музейной вещи и письме.</p>'+button('Сопоставить признаки · '+p.catalogMarks.length+'/2','catalog-open')+'</div>';
 if(p.phase==='keyReview')inner='<div class="scene-card"><span class="eyebrow">Доступ к витрине</span><h2>Проверить документы</h2><p>Изучите два журнала, резервный конверт и наблюдения Алисы.</p>'+button('Осмотреть · '+p.keyReviewed.length+'/4','key-review-open')+'</div>';
 if(p.phase==='challenge')inner='<div class="scene-card"><span class="eyebrow">Предъявление улик</span><h2>Проверить показание</h2><p>Какие материалы позволяют оценить слова Полины?</p>'+button('Сопоставить улики','challenge-open')+'</div>';
 if(p.phase==='caseRequest')inner='<div class="scene-card"><span class="eyebrow">Футляр</span><h2>Попросить разрешение</h2><p>Пятнов предъявляет уже проверенные улики. Осмотр возможен только с согласия Полины.</p>'+button('Предъявить материалы','case-request-open')+'</div>';
 if(p.phase==='consent')inner='<div class="speech scene-advance" role="button" tabindex="0" data-action="after-consent" title="Продолжить" data-speaker="Полина"><div class="speaker">Полина</div><p>'+escape(s.consent)+'</p></div>';
 if(p.phase==='caseExamine')inner='<div class="scene-card"><span class="eyebrow">Осмотр с согласия Полины</span><h2>Исследовать содержимое</h2><p>Откройте снимок и сопоставьте признаки с музейным каталогом.</p>'+button('Осмотреть · '+p.caseMarks.length+'/3','case-examine-open')+'</div>';
 if(p.phase==='verdict')inner='<div class="scene-card"><span class="eyebrow">Итоговое расследование</span><h2>Собрать версию</h2><p>Обоснуйте пять выводов с помощью собранных улик.</p>'+button('Открыть доску · '+verdictCardCount(p)+'/5','verdict-open')+'</div>';
 if(p.phase==='ready')inner='<div class="scene-card"><span class="eyebrow">Математическая разминка</span><h2>'+escape(s.context)+'</h2><p>'+escape(s.detail)+'</p>'+button('Открыть задание','start-task')+'</div>';
 if(p.phase==='task')inner='<div class="scene-card"><span class="eyebrow">'+escape(s.title)+'</span><h2>Задание ожидает решения</h2><p>Черновик и открытые подсказки остаются в текущем сеансе.</p>'+button('Продолжить задание','resume-task')+'</div>';
 if(p.phase==='evidence')inner='<div class="scene-card"><span class="clue-tag">'+eid(S.scene)+' · новая улика</span><h2>'+escape(s.clue)+'</h2><p>Изучите материал и добавьте его в дело.</p>'+button('Открыть документы','inspect-clue')+'</div>';
 if(p.phase==='completed')inner='<div class="scene-card"><span class="clue-tag">'+eid(S.scene)+' · в деле</span><h2>'+(['Пора в «Котофей»','Поговорим с хозяином','Время заглянуть за барную стойку','Поговорим с Алисой','Фотографии ждут в кабинете','Когда произошла подмена?','Пора поговорить с аукционером','След ведёт в музей','Пора вернуться в кафе','Поговорим у гардероба','Материалы собраны','Версия обоснована'][S.scene])+'</h2><p>'+(['Архивный запрос выполнен.','Витрина осмотрена. Баюн ждёт вопросов.','Квитанция изучена.','Объяснение бармена записано. Алиса обещает показать фотографии.','Фотоархив собран.','Различия найдены. Теперь восстановим время.','Временной интервал установлен.','Документы получены.','Каталог и письмо сопоставлены.','Показание проверено.','Обе фигурки осмотрены.','Все пять выводов подтверждены. Пора рассказать участникам, как связаны события.'][S.scene])+'</p>'+(S.scene<specs.length-1?button(['Перейти в кафе','Поговорить с Баюном','К барной стойке','В гардероб','Вернуться в кабинет','Восстановить хронологию','Поговорить с Валерианом','Вернуться в кабинет','Вернуться в кафе','К гардеробу','Вернуться в кабинет','Перейти к финалу'][S.scene],'next-scene'):'<p class="caption">Одиннадцать сцен этой сборки пройдены.</p>')+button('Перечитать улику','inspect-clue','secondary')+'</div>';
 if(S.scene===12&&p.phase==='completed')inner='<div class="scene-card final-card"><span class="clue-tag">Дело завершено</span><h2>Фарфоровое алиби раскрыто</h2><p>12 заданий решены, 12 материалов собраны, 5 выводов обоснованы.</p>'+button('Итоги занятия','report')+button('Итоговая версия','final-version','secondary')+button('Перечитать финал','replay-final','secondary')+'</div>';
 sceneBody.innerHTML=inner;
 if(hadAdvanceFocus&&!panel.open)sceneBody.querySelector('.scene-advance,button.primary')?.focus({preventScroll:true});
 for(const b of document.querySelectorAll('[data-open]'))b.setAttribute('aria-expanded',String(panel.open&&(b.dataset.open===modalKind||b.dataset.open==='tasks'&&['task','answer-ok','report'].includes(modalKind))));
 fitArt();
}
function openModal(kind,title,sub,body){if(!['revisit','review-doc','review-photo'].includes(kind))reviewScene=null;if(!panel.open)lastFocus=document.activeElement;tick();modalKind=kind;panel.dataset.kind=kind;$('#modal-title').textContent=title;$('#modal-kicker').textContent=sub;$('#modal-body').innerHTML=body;if(!panel.open)panel.showModal();panel.scrollTop=0;tick();render();if(kind==='task')setTimeout(()=>$('#answer-input')?.focus(),0);else $('#modal-close').focus();}
function closeModal(){reviewScene=null;if(!panel.open)return;tick();panel.close();modalKind='';panel.dataset.kind='';tick();if(dirty)writeNow();render();if(lastFocus?.isConnected)lastFocus.focus();else sceneBody.querySelector('.scene-advance,button')?.focus();}
function inspectionDetail(k){
 if(k==='podium')return '<p>Подиум пуст. На стекле и корпусе не видно повреждений.</p>';
 if(k==='lock')return '<p>Замок закрывается штатно; видимых следов взлома нет. Это наблюдение, не доказательство того, кто открыл витрину.</p>';
 return '<div class="reconstruction"><figure><div class="recon-light"><span>Свет включён</span></div><figcaption>До традиционного отключения</figcaption></figure><figure><div class="recon-dark"><span>22:00 · темнота</span></div><figcaption>Свет выключен на одну минуту</figcaption></figure></div><p>Условная реконструкция по программе E01, не фотография события. После включения света Баюн заметил пропажу.</p>';
}
function showInspection(k=''){
 const p=P();if(S.scene!==1||p.phase!=='inspect')return;
 if(inspectedKeys.includes(k)&&!p.inspected.includes(k))update(()=>p.inspected.push(k));
 const names={podium:'Подиум',lock:'Замок',dark:'Отключение света'};
 let content='<div class="inspection-options">'+inspectedKeys.map(x=>button(names[x]+(p.inspected.includes(x)?' ✓':''),'observe-'+x,k===x?'primary':'ghost')).join('')+'</div>';
 content+='<div class="panel-card">'+(k?inspectionDetail(k):'<p>Выберите, что осмотреть. Все три наблюдения попадут в блокнот.</p>')+'</div>';
 content+='<div class="row space"><span class="muted">Осмотрено '+p.inspected.length+'/3</span>'+(p.inspected.length===3?button('Завершить осмотр','finish-inspect'):'')+'</div>';
 openModal('inspection','Витрина «Котофея»','Осмотр места исчезновения',content);
}
function showTask(){if(guard())return;
 const p=P(),s=spec();if(s.taskId===null){showReport();return;}if(p.solved){if(!resumePuzzle(p.phase)&&p.phase!=='consent')showClue(S.scene);return;}
 if(!['ready','task'].includes(p.phase)){openModal('tasks','Задания',s.title,'<p>Задание откроется после сюжетного действия текущей сцены.</p>');return;}
 if(blocked)enterMemory();
 if(p.phase==='ready')update(()=>p.phase='task');
 const hints=s.hints.slice(0,p.hints).map((h,i)=>'<div class="hint"><strong>Подсказка '+(i+1)+'.</strong> '+h+'</div>').join('');
 const last=p.attempts.at(-1),feedback=last?.result==='wrong'&&last.value===p.draft?'<div class="feedback wrong" id="feedback" role="status">Ответ пока не совпал. Проверьте вычисления и знак производной.</div>':'<div class="feedback" id="feedback" role="status"></div>';
 const body='<div class="math-question"><p>'+escape(s.prompt)+'</p><math display="block"><mrow>'+s.formula+'</mrow></math>'+(s.domain?'<p class="math-domain">на отрезке <math><mrow>'+s.domain+'</mrow></math>.</p>':'')+'<div class="source">ЕГЭ · №12 · '+escape(s.source)+' · ФИПИ</div></div><p class="muted">Решите задачу в тетради. Введите только числовой ответ.</p><form id="answer-form" class="answer-form" novalidate><label for="answer-input">Ответ</label><div class="answer-row"><input id="answer-input" type="text" inputmode="decimal" autocomplete="off" maxlength="64" value="'+escape(p.draft)+'" placeholder="Например, 2,5"><button class="primary" type="submit">Проверить</button></div>'+feedback+'</form><div class="hint-list" id="hint-list">'+hints+'</div><div class="row space"><button data-action="hint" '+(p.hints>=3?'disabled':'')+'>Подсказка '+p.hints+'/3</button><button data-action="defer">Отложить</button></div>';
 openModal('task','Исследуйте функцию',s.title+' · ЕГЭ №12',body);
 const input=$('#answer-input');input.addEventListener('input',()=>{if(guard())return;if(blocked)enterMemory();p.draft=input.value.slice(0,64);$('#feedback').textContent='';$('#feedback').className='feedback';scheduleSave();});
 $('#answer-form').addEventListener('submit',e=>{e.preventDefault();submitAnswer();});
}
function submitAnswer(){if(guard())return;const p=P();if(spec().taskId===null||pending||p.phase!=='task'||p.solved)return;if(blocked)enterMemory();const input=$('#answer-input');if(!input)return;p.draft=input.value.slice(0,64);const result=check(p.draft);if(result==='format'){$('#feedback').textContent='Введите конечное число. Допустима запятая или точка.';$('#feedback').className='feedback wrong';scheduleSave();input.focus();return;}pending=true;update(()=>{if(p.attempts.length>=1000){p.attempts.shift();p.earlierAttempts=(p.earlierAttempts||0)+1;}p.attempts.push({value:p.draft,result,time:Date.now()});if(result==='correct'){p.solved=true;p.phase=S.scene===5?'compare':S.scene===6?'timeline':S.scene===8?'catalog':S.scene===9?'keyReview':S.scene===10?'caseRequest':'evidence';}});pending=false;
 if(result==='correct'){const follow={5:['Теперь сравните фотографии.','Сравнить снимки','compare-open'],6:['Теперь определите время исчезновения.','Восстановить время','timeline-open'],8:['Теперь сопоставьте описание в каталоге и письме.','Сопоставить признаки','catalog-open'],9:['Теперь изучите четыре материала об обстоятельствах доступа.','Проверить документы','key-review-open'],10:['Теперь предъявите ранее собранные материалы и попросите разрешение.','Предъявить материалы','case-request-open']}[S.scene];openModal('answer-ok','Ответ верный','Математическая разминка завершена','<div class="feedback correct">✓ Задание решено.'+(follow?'':' Улика '+eid(S.scene)+' получена.')+'</div><p>'+escape(follow?follow[0]:spec().clue)+'</p><div class="row end">'+(follow?button(follow[1],follow[2]):button('Открыть документы','inspect-clue'))+'</div>');}
 else{$('#feedback').textContent='Ответ пока не совпал. Проверьте вычисления и знак производной.';$('#feedback').className='feedback wrong';input.focus();input.select();}
}
function showClues(){const unlocked=S.steps.map((p,i)=>isClue(p,i)?'<div class="panel-card"><div class="row space"><div><span class="clue-tag">'+eid(i)+'</span><h3>'+escape(specs[i].clue)+'</h3></div>'+button('Открыть','clue-'+i,'ghost')+'</div></div>':'').join('');openModal('clues','Улики','Материалы дела',(unlocked||'<p>Пока нет собранных улик.</p>')+(P().phase==='verdict'?'<div class="row end">'+button('К доске','verdict-open')+'</div>':''));}
function showClue(i=S.scene){if(!int(i,specs.length-1)||!isClue(S.steps[i],i)){if(i!==S.scene||!resumePuzzle(P().phase))showClues();return;}const p=S.steps[i];if(i===4||i===5||i===7)photoReturn=i;if(!p.opened)update(()=>p.opened=true);openModal('clues',specs[i].clue,'Улика '+eid(i),docs(i)+(i===S.scene&&p.phase==='evidence'?'<div class="row end">'+button(S.scene===9?'Сохранить в дело и проверить показание':S.scene===11?'Перейти к итоговой доске':'Сохранить в дело и закончить сцену','finish-scene')+'</div>':'<div class="row end">'+button('Все улики','all-clues','ghost')+(P().phase==='verdict'?button('К доске','verdict-open'):'')+'</div>'));}
function revisit(i,line=0){
 if(!int(i,S.scene)||!S.steps[i]?.finished)return;
 const s=specs[i],lines=s.lines.slice();
 if(s.consent)lines.push(['Полина',s.consent]);
 if(s.postline)lines.push([s.postSpeaker||'Пятнов',s.postline]);
 if(s.thought)lines.push(['Мысли Пятнова',s.thought]);
 if(!int(line,lines.length-1))return;
 const [name,words,via]=lines[line],art=['office-talk','cafe-art','cafe-art','bar-art','cloak-art','study-art','study-art','auction-art','study-art','polina-art','polina-art','study-art','finale-art'][i];
 const img=$('#'+art), next='revisit-'+i+'-'+(line+1);
 const back=button('К маршруту','route','ghost');
 const nav='<div class="row space">'+back+(i<12?button('Открыть улику '+eid(i),'review-doc-'+i,'ghost'):'')+button('Вернуться к игре','exit-review')+'</div>';
 const dialogue='<span class="review-lines"><strong>'+escape(name)+(via?' · '+escape(via):'')+'</strong><span>'+escape(words)+'</span></span>';
 const controls='<div class="row space">'+(line?button('Назад','revisit-'+i+'-'+(line-1),'ghost'):'<span></span>')+'<span class="muted">'+(line+1)+' из '+lines.length+'</span>'+(line+1<lines.length?'<span></span>':button('Сначала','revisit-'+i))+'</div>';
 reviewScene=i;openModal('revisit',s.title,'Повторный осмотр · '+s.place,nav+'<img class="review-art" src="'+escape(img.src||'')+'" alt="'+escape(img.alt||s.place)+'">'+(line+1<lines.length?'<button type="button" class="review-speech" title="Следующая реплика" data-action="'+next+'">'+dialogue+'</button>':dialogue)+controls);

 const focus=$('#modal-body .review-speech')||$('#modal-body [data-action="exit-review"]');focus?.focus({preventScroll:true});
}
function showCase(){
 const content='<div id="case-save">'+caseSaveHtml()+'</div>'+(P().phase==='verdict'?'<div class="panel-card">'+button('Продолжить итоговую версию','verdict-open')+'</div>':S.steps[11].verdictDone?'<div class="panel-card">'+button('Итоговая версия','final-version','ghost')+'</div>':'')+'<p>Гоша Пятнов расследует исчезновение фарфорового кота из кафе «Котофей».</p><div class="panel-card"><h3>Собранные материалы</h3>'+(clueCount()?S.steps.map((p,i)=>isClue(p,i)?'<div class="row space case-clue"><span>'+eid(i)+' · '+escape(specs[i].clue)+'</span>'+button('Открыть','clue-'+i,'ghost')+'</div>':'').join(''):'<p>Пока нет документов.</p>')+'</div>'+(S.steps[6].noteState==='saved'?'<div class="panel-card"><h3>Промежуточная версия</h3><p class="suspect-saved">'+escape(S.steps[6].note)+'</p><p class="muted">Личная заметка после хронологии; не оценивалась.</p></div>':'')+'<div class="panel-card"><h3>Маршрут</h3><ul class="case-list">'+specs.map((s,i)=>i>S.scene?'<li class="muted"><span aria-hidden="true">○</span> Сцена '+(i+1)+'</li>':'<li><span class="done-mark">'+(S.steps[i].finished?'✓':S.scene===i?'●':'○')+'</span><div><strong>'+escape(s.title)+'</strong><br><span class="muted">'+escape(s.place)+(S.scene===i?' · текущая сцена':'')+'</span></div>'+(S.steps[i].finished?button('Осмотреть','revisit-'+i,'ghost revisit'):'')+'</li>').join('')+'</ul></div>';
 openModal('case','Дело о фарфоровом алиби','Папка расследования',content);
}
function showHistory(){const items=S.steps.map((p,i)=>p.seenLines?'<h3>'+escape(specs[i].title)+'</h3>'+specs[i].lines.slice(0,p.seenLines).map(([who,text,via])=>'<div class="history-entry"><strong>'+escape(who)+(via?' · '+escape(via):'')+'</strong><p>'+escape(text)+'</p></div>').join('')+(p.thoughtSeen&&specs[i].thought?'<div class="history-entry inner"><strong>Мысли Пятнова</strong><p>'+escape(specs[i].thought)+'</p></div>':'')+(specs[i].postline&&(p.phase==='postline'||p.finished)?'<div class="history-entry"><strong>'+escape(specs[i].postSpeaker||'Пятнов')+'</strong><p>'+escape(specs[i].postline)+'</p></div>':'')+(i===10&&['consent','caseExamine','evidence','completed'].includes(p.phase)?'<div class="history-entry"><strong>Полина</strong><p>'+escape(specs[i].consent)+'</p></div>':''):'').join('');openModal('history','История разговора','Открытые сцены',items||'<p>Разговор ещё не начался.</p>');}
function fmt(ms){return Math.floor(ms/60000)+' мин '+Math.floor(ms/1000)%60+' с';}
function showReport(){const final=S.steps[12].finished,rows=[['Решено заданий',solvedCount()+' из 12'],['Собрано материалов',clueCount()+' из 12'],['Обосновано выводов',verdictCardCount(S.steps[11])+' из 5'],['Попыток',S.steps.reduce((a,p)=>a+p.attempts.length+(p.earlierAttempts||0),0)],['Подсказок',S.steps.reduce((a,p)=>a+p.hints,0)],...['activeMs','pausedMs','hiddenMs'].map((k,i)=>[['Открытое задание','Отложено / пауза','Вкладка скрыта'][i],fmt(S.steps.reduce((a,p)=>a+p[k],0))])];const note=final&&S.steps[6].noteState==='saved'?'<details class="photo-description"><summary>Сравнить с моей промежуточной версией</summary><p class="suspect-saved">'+escape(S.steps[6].note)+'</p><p class="muted">Эта заметка не оценивалась. Посмотрите, какие из поздних улик уточнили ваше первоначальное предположение.</p>'+button('Итоговая версия','final-version','ghost')+'</details>':'';openModal('report',final?'Итоги занятия':'Отчёт по расследованию',final?'Дело завершено':('Сцена '+(S.scene+1)+' из 13'),'<div class="panel-card">'+rows.map(([k,v])=>'<div class="setting-line"><span>'+escape(k)+'</span><strong>'+escape(v)+'</strong></div>').join('')+'</div><p class="muted">Время — наблюдаемая длительность состояния интерфейса, а не точное время умственной работы.</p>'+note+'<div class="row">'+(S.steps[11].verdictDone?button('Итоговая версия','final-version','ghost'):'')+button('Экспортировать прогресс','export','ghost')+'</div>');}
function showSettings(){openModal('settings','Настройки','Пятнов','<div class="setting-line"><label for="motion">Движение и дождь</label><input id="motion" type="checkbox" '+(S.settings.motion?'checked':'')+'></div><div class="setting-line"><label for="scale">Размер текста</label><select id="scale">'+[['normal','100%'],['large','120%'],['largest','200%']].map(([v,t])=>'<option value="'+v+'" '+(S.settings.scale===v?'selected':'')+'>'+t+'</option>').join('')+'</select></div><div class="setting-line" data-audio-control><label for="sound-enabled">Фоновый звук</label><input id="sound-enabled" type="checkbox" '+(ambience?.state().enabled?'checked':'')+'></div><div class="setting-line" data-audio-control><label for="sound-volume">Громкость</label><div class="sound-slider"><input id="sound-volume" type="range" min="0" max="100" step="1" value="'+(ambience?.state().volume??30)+'"><output id="sound-volume-value" for="sound-volume">'+(ambience?.state().volume??30)+'%</output></div></div><h3>Сохранение</h3><div class="row">'+button('Экспорт','export','ghost')+button('Импорт','import','ghost')+button('Отчёт','report','ghost')+'</div><hr class="separator">'+button('Начать заново','ask-reset','ghost'));
 $('#sound-enabled')?.addEventListener('change',e=>ambience?.setEnabled(e.target.checked));$('#sound-volume')?.addEventListener('input',e=>ambience?.setVolume(e.target.value));$('#motion')?.addEventListener('change',e=>{update(()=>S.settings.motion=e.target.checked);});$('#scale')?.addEventListener('change',e=>{update(()=>S.settings.scale=e.target.value);});}
function reset(){if(blocked)enterMemory();const prefs=clone(S.settings),rev=S.revision;S=fresh();S.settings=prefs;S.revision=rev;S.writer=token;timeState=null;tick();writeNow();closeModal();render();}
function takeover(){
 if(checking)return;
 if((dirty||storageMode==='memory')&&!confirm('Загрузить последнее общее сохранение? Изменения только в этой вкладке будут заменены. Чтобы сохранить их, отмените действие и нажмите «Экспорт».'))return;
 claimInitial(true);
}
function action(name){
 if(!['export','takeover','memory','toggle-sound'].includes(name)&&guard())return;
 if(name==='route'){showCase();$('#modal-body .case-list')?.scrollIntoView?.({block:'nearest'});return;}
 if(name==='exit-review'){closeModal();return;}
 const review=/^revisit-(\d{1,2})(?:-(\d{1,2}))?$/.exec(name);
 if(review){revisit(+review[1],Number(review[2]||0));return;}
 const doc=/^review-doc-(\d{1,2})$/.exec(name);
 if(doc){const i=+doc[1];if(i<12&&S.steps[i]?.finished&&isClue(S.steps[i],i)){
 if([4,5,7].includes(i))photoReturn=i;
 reviewScene=i;openModal('review-doc',specs[i].clue,'Повторный осмотр · '+eid(i),'<div class="row">'+button('К сцене','revisit-'+i,'ghost')+button('Вернуться к игре','exit-review')+'</div>'+docs(i));

 }return;}
 if(name==='toggle-sound'){ambience?.toggle();return;}
 if(name==='export'){exportSave();return;}if(name==='import'){$('#restore-file').click();return;}if(name==='memory'){enterMemory();closeModal();render();return;}if(name==='takeover'){takeover();return;}if(name==='report'){showReport();return;}if(name==='defer'){closeModal();return;}
 if(/^clue-[0-9]{1,2}$/.test(name)){showClue(Number(name.slice(5)));return;}
 if(/^photo-[0-5]$/.test(name)){showPhoto(Number(name.slice(6)));return;}
 if(/^compare-view-(both|0|1)$/.test(name)){compareView=name.slice(13);showCompare();return;}
 if(/^mark-[01]-(ear|tail|bow|paws)$/.test(name)){selectMark(name.slice(5),true,'[data-action="'+name+'"]');return;}
 if(/^interval-(before|between|later|dark)$/.test(name)){selectInterval(name.slice(9));return;}
 if(/^catalog-(chip|stamp)-(left|right|base|147|174|tm)$/.test(name)){const [,k,v]=name.split('-');chooseCatalog(k,v);return;}
 if(/^review-key-(keys|reserve|cloak|witness)$/.test(name)){showKeyReview(name.slice(11));return;}
 if(/^challenge-card-[0-9]$/.test(name)){toggleChallenge(Number(name.slice(15)));return;}
 if(/^challenge-conclusion-(conflict|no-access|guilty)$/.test(name)){chooseChallenge(name.slice(21));return;}
 if(/^case-base-[ab]$/.test(name)){inspectBase(name.slice(10));return;}
 if(/^case-mark-(ear|tail|stamp)-[ab]$/.test(name)){const [,,k,v]=name.split('-');markCase(k,v);return;}
 if(/^verdict-tab-[0-4]$/.test(name)){changeVerdict(Number(name.slice(12)));return;}
 if(/^verdict-value-[a-z]+$/.test(name)){setVerdictValue(name.slice(14));return;}
 if(/^verdict-card-[0-9]{1,2}$/.test(name)){toggleVerdictCard(Number(name.slice(13)));return;}
 if(/^verdict-read-[0-9]{1,2}$/.test(name)){if(S.scene===11&&P().phase==='verdict')showClue(Number(name.slice(13)));return;}
 if(name.startsWith('observe-')){showInspection(name.slice(8));return;}
 const p=P();
 switch(name){
 case 'answer-call':if(p.phase==='ring')update(()=>{p.phase='dialogue';p.line=0;p.seenLines=1;});break;
 case 'next-line':if(p.phase==='dialogue')update(()=>{if(p.line<spec().lines.length-1){p.line++;p.seenLines=Math.max(p.seenLines,p.line+1);}else if(S.scene===0||S.scene===12){p.phase='thought';p.thoughtSeen=true;}else p.phase=S.scene===1?'inspect':'ready';});break;
 case 'after-thought':if(p.phase==='thought'){update(()=>{if(S.scene===0)p.phase='ready';else if([1,8].includes(S.scene)&&p.opened&&p.solved){p.phase='completed';p.finished=true;}else if(S.scene===6&&p.opened&&p.solved)p.phase='suspect';else if(S.scene===12&&!p.finished){p.phase='completed';p.finished=true;p.finalAt=Date.now();}});if(P().phase==='suspect')showSuspect();}break;
 case 'after-postline':if([3,5,9].includes(S.scene)&&p.phase==='postline'&&p.opened&&p.solved)update(()=>{p.phase='completed';p.finished=true;});break;
 case 'compare-open':showCompare();break;
 case 'finish-compare':if(S.scene===5&&p.phase==='compare'&&p.marks.length===4){update(()=>p.phase='evidence');showClue(5);}break;
 case 'timeline-open':showTimeline();break;
 case 'catalog-open':showCatalog();break;
 case 'key-review-open':showKeyReview();break;
 case 'finish-key-review':if(S.scene===9&&p.phase==='keyReview'&&p.keyReviewed.length===4){update(()=>p.phase='evidence');showClue(9);}break;
 case 'challenge-open':showChallenge();break;
 case 'check-challenge':checkChallenge();break;
 case 'case-request-open':showCaseRequest();break;
 case 'request-consent':if(S.scene===10&&p.phase==='caseRequest'&&S.steps[9].challengeDone&&challengeCorrect(S.steps[9])){update(()=>p.phase='consent');closeModal();}break;
 case 'after-consent':if(S.scene===10&&p.phase==='consent'){update(()=>p.phase='caseExamine');showCaseInspection();}break;
 case 'case-examine-open':showCaseInspection();break;
 case 'verdict-open':showVerdict();break;
 case 'verdict-check-one':checkVerdict(false);break;
 case 'verdict-check-all':checkVerdict(true);break;
 case 'verdict-next':if(S.scene===11&&p.phase==='verdict'&&p.verdictIndex<4)changeVerdict(p.verdictIndex+1);break;
 case 'final-version':showFinalVersion();break;
 case 'replay-final':replayFinal();break;
 case 'finish-case-examine':if(S.scene===10&&p.phase==='caseExamine'&&p.caseMarks.length===3&&p.caseBases.length===2){update(()=>p.phase='evidence');showClue(10);}break;
 case 'finish-catalog':if(S.scene===8&&p.phase==='catalog'&&p.catalogMarks.length===2){update(()=>p.phase='evidence');showClue(8);}break;
 case 'suspect-open':showSuspect();break;
 case 'save-suspect':finishSuspect(true);break;
 case 'skip-suspect':finishSuspect(false);break;
 case 'inspect':showInspection();break;
 case 'finish-inspect':if(S.scene===1&&p.phase==='inspect'&&p.inspected.length===3){update(()=>p.phase='ready');closeModal();}break;
 case 'start-task':case 'resume-task':showTask();break;
 case 'hint':if(p.phase==='task'&&p.hints<3){const v=$('#answer-input')?.value??p.draft;update(()=>{p.draft=v;p.hints++;});showTask();}break;
 case 'inspect-clue':showClue();break;
 case 'all-clues':showClues();break;
 case 'finish-scene':if(p.solved&&p.opened&&p.phase==='evidence'){update(()=>{if([1,6,8].includes(S.scene)){p.phase='thought';p.thoughtSeen=true;}else if([3,5].includes(S.scene)){p.phase='postline';}else if(S.scene===9){p.phase='challenge';}else if(S.scene===11){p.phase='verdict';}else{p.phase='completed';p.finished=true;}});closeModal();announce('Улика '+eid(S.scene)+' добавлена в дело.');}break;
 case 'next-scene':if(p.finished&&S.scene<specs.length-1){update(()=>{S.scene++;P().phase='dialogue';P().seenLines=1;});closeModal();}break;
 case 'ask-reset':openModal('settings','Начать заново?','Сохранение текущего сеанса','<p>Текущие ответы, подсказки и улики будут сброшены. При необходимости сначала экспортируйте прогресс.</p><div class="row">'+button('Экспорт','export','ghost')+button('Сбросить','reset')+button('Отмена','cancel-reset','ghost')+'</div>');break;
 case 'cancel-reset':showSettings();break;
 case 'reset':reset();break;
 }
}
let previousAdvance=null;
function repeatedAdvance(e,b){
 if(!e.detail){previousAdvance=null;return false;}
 const now=performance.now(),x=e.clientX,y=e.clientY;
 const last=previousAdvance;
 if(last&&now-last.time<330&&Math.hypot(x-last.x,y-last.y)<18)return true;
 if(b.classList?.contains('scene-advance')||b.classList?.contains('review-speech')||b.classList?.contains('revisit'))previousAdvance={time:now,x,y};
 else previousAdvance=null;
 return false;
}
document.addEventListener('click',e=>{const b=e.target.closest('button,[role="button"][data-action]');if(b?.dataset.action!=='toggle-sound'&&!e.target.closest?.('[data-audio-control]'))ambience?.activate();if(!b||b.disabled)return;if(repeatedAdvance(e,b))return;if(b.dataset.comparePhoto!==undefined){const i=Number(b.dataset.comparePhoto);if(e.detail===0){showCompare('',true,'[data-action="mark-'+i+'-ear"]');return;}const r=b.querySelector('.photo-art')?.getBoundingClientRect();if(r&&r.width>0&&r.height>0)selectMark(hitCompare(i,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height),false,'[data-compare-photo="'+i+'"]');return;}if(b.dataset.action){action(b.dataset.action);return;}if(b.dataset.open){let k=b.dataset.open;if(k!=='case'&&guard())return;if(k==='case')showCase();if(k==='clues')showClues();if(k==='history')showHistory();if(k==='tasks'){if(P().solved&&!['compare','timeline','suspect','catalog','keyReview','challenge','caseRequest','caseExamine','verdict'].includes(P().phase))showReport();else showTask();}if(k==='settings')showSettings();}});
$('#modal-close').addEventListener('click',closeModal);panel.addEventListener('cancel',e=>{e.preventDefault();closeModal();});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!document.activeElement?.closest?.('[data-audio-control]')&&document.activeElement?.id!=='sound-toggle'&&!e.repeat)ambience?.activate();if(panel.open&&modalKind==='revisit'&&e.key==='Enter'&&e.repeat){e.preventDefault();return;}if(e.isComposing||panel.open||e.altKey||e.ctrlKey||e.metaKey)return;const active=document.activeElement,focusedAdvance=active?.classList?.contains('scene-advance');if(e.key!=='Enter'&&!(e.key===' '&&focusedAdvance))return;if(active?.isContentEditable||(!focusedAdvance&&['INPUT','TEXTAREA','SELECT','BUTTON','A'].includes(active?.tagName)))return;const next={ring:'answer-call',dialogue:'next-line',thought:'after-thought',postline:'after-postline',consent:'after-consent'}[P().phase];if(next){e.preventDefault();if(!e.repeat)action(next);return;}if(e.key==='Enter'&&!e.repeat){const b=sceneBody.querySelector('button.primary');if(b){e.preventDefault();b.click();}}});
$('#restore-file').addEventListener('change',async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{if(file.size>4000000)throw Error('Файл слишком большой');const o=JSON.parse(await file.text()),n=migrate(o.state);if(o.format!=='pyatnov-pilot-save'||![1,2,3,4,5,6,VERSION].includes(o.version)||!valid(n))throw Error('Неверный формат или повреждённое сохранение');if(guard())return;if(!confirm('Заменить текущий прогресс импортированным?'))return;let rev=expected;S=n;S.writer=token;S.revision=rev;broken=null;timeState=null;if(storageMode==='ok'&&!blocked){writeNow();}else{enterMemory();}closeModal();tick();render();announce('Прогресс восстановлен.');}catch(err){announce('Не удалось импортировать: '+err.message);}});
document.addEventListener('visibilitychange',()=>{ambience?.setVisible(!document.hidden);tick();if(storageMode==='ok'&&!blocked)writeNow();});
window.addEventListener('pagehide',()=>{ambience?.setVisible(false);tick();if(writerOwned)writeNow();timeState=null;suspended=true;releaseWriter();});
window.addEventListener('pageshow',()=>{if(suspended){suspended=false;if(storageMode==='ok'&&!blocked)claimInitial();}ambience?.setVisible(!document.hidden);timeMark=performance.now();timeState=clockKind();});
setInterval(()=>{if(timeState&&!blocked){tick();if(storageMode==='ok')writeNow();}},5000);
// Measured coordinates in the 1672×941 original illustration: each pane avoids opaque mullions.
const panes=[
 [[54,154],[159,172],[159,386],[54,382]],
 [[201,179],[305,198],[305,394],[201,389]],
 [[326,202],[411,219],[411,402],[326,396]],
 [[438,225],[519,238],[519,408],[438,404]],
 [[125,420],[159,420],[159,458],[125,453]],
 [[201,420],[305,425],[305,589],[201,594]],
 [[326,429],[411,434],[411,586],[326,588]],
 [[438,438],[519,442],[519,581],[438,584]]
];
function fitArt(){
 const a=$('.scene .art'),frame=$('#art-frame');if(!a||!frame||!a.clientWidth||!a.clientHeight)return;
 const w=a.clientWidth,h=a.clientHeight,cafe=!inOffice(S.scene),img=$(S.scene===3?'#bar-art':S.scene===4?'#cloak-art':S.scene===7?'#auction-art':S.scene===9||S.scene===10?'#polina-art':S.scene===12?'#finale-art':'#cafe-art'),baseW=cafe?(img?.naturalWidth||1672):1672,baseH=cafe?(img?.naturalHeight||941):941,s=Math.max(w/baseW,h/baseH),iw=baseW*s,ih=baseH*s;
 const alignX=cafe?.70:w<=800?.68:.70,alignY=cafe?(S.scene===4?.03:S.scene===3?.16:.22):w<=800?.50:.54;
 frame.style.setProperty('--frame-w',iw+'px');frame.style.setProperty('--frame-h',ih+'px');
 frame.style.setProperty('--frame-x',((w-iw)*alignX)+'px');frame.style.setProperty('--frame-y',((h-ih)*alignY)+'px');
 frame.style.setProperty('--fall-distance',(ih*.20)+'px');
}
function makeRain(){
 const r=$('#glass-rain');if(!r)return;
 let seed=1234567;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 r.innerHTML=panes.map((points,i)=>{
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
  const clip=points.map(([x,y])=>(100*x/1672).toFixed(3)+'% '+(100*y/941).toFixed(3)+'%').join(',');
  const count=i===4?4:9;
  let drops='';
  for(let n=0;n<count;n++){
   const x=(xmin+(xmax-xmin)*rnd())/1672*100,y=(ymin-165+(ymax-ymin+165)*rnd())/941*100;
   const dur=(1.65+rnd()*1.75).toFixed(2),delay=(-rnd()*3.4).toFixed(2);
   const length=(13+rnd()*29)/941*100;
   drops+='<i class="glass-drop" style="--x:'+x.toFixed(3)+'%;--y:'+y.toFixed(3)+'%;--length:'+length.toFixed(3)+'%;--speed:'+dur+'s;--delay:'+delay+'s"></i>';
  }
  return '<div class="rain-pane" style="clip-path:polygon('+clip+')">'+drops+'</div>';
 }).join('');
}
claimInitial();tick();render();
// An optional visual effect must never prevent the initial scene from becoming interactive.
for(const [id,key] of [['#cafe-art','--cafe-photo'],['#archive-pair','--archive-pair'],['#archive-extras','--archive-extras']]){const src=$(id)?.getAttribute?.('src');if(src)document.documentElement.style.setProperty(key,'url("'+src+'")');}
try{makeRain();fitArt();for(const id of ['#cafe-art','#bar-art','#cloak-art','#study-art','#auction-art','#polina-art','#finale-art'])$(id)?.addEventListener('load',fitArt);window.addEventListener('resize',fitArt);
if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(fitArt);observer.observe($('.scene .art'));}}catch(e){console.warn('Rain effect unavailable:',e);}
})();
