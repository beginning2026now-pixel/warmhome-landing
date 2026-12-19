/*!
 * Перевірка полів «Ім’я», «Прізвище» та «Місто» для форми замовлення WINTER GEAR.
 *   validateFirstName / validateSurname / validateCity(value) → '' якщо значення правдоподібне, або текст помилки українською.
 * Працює в браузері (window.validateFirstName, window.validateSurname), у Node (module.exports)
 * і в Google Apps Script (глобальні функції).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.validateFirstName = api.validateFirstName; root.validateSurname = api.validateSurname; root.validateCity = api.validateCity; root.NameValidation = api; }
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  var CYR = 'а-яА-ЯёЁґҐєЄіІїЇьЬъЪ';
  var CONS = 'бвгґджзйклмнпрстфхцчшщ';
  var VOWEL = /[аеєиіїоуюяёыэ]/;
  // очевидні фейки та розкладковий мотлох — спільні для імені й прізвища
  var BLACK = ['тест', 'тестов', 'тестовий', 'test', 'qwe', 'asd', 'zxc', 'йцу', 'йцук', 'йцукен', 'фыв', 'фыва', 'фів', 'фіва', 'ячс', 'ячсм',
    'абв', 'абвг', 'абвгд', 'прізвище', 'фамилия', 'фамілія', 'імя', 'имя', 'none', 'null', 'нет', 'ні', 'немає', 'нема', 'анонім', 'аноним',
    'пупкин', 'пупкін', 'хз', 'клієнт', 'клиент', 'покупець', 'покупатель', 'юзер', 'адмін', 'админ', 'никто', 'ніхто', 'хтось', 'ктото'];
  var BLACK_START = /^(тест|йцу|фыв|фів|ячс|абвг|прізвищ|фамил|фаміл)/;
  // 4 сусідні клавіші поспіль у рядку клавіатури (укр./рос. розкладки)
  var KB_ROWS = ['йцукенгшщзхї', 'фівапролджє', 'ячсмитьбю', 'йцукенгшщзхъ', 'фывапролджэ'];
  var KB_SEQ = [];
  KB_ROWS.forEach(function (r) { for (var i = 0; i + 4 <= r.length; i++) KB_SEQ.push(r.slice(i, i + 4)); });

  // Прізвища: м’яка перевірка типових закінчень. Нічого не блокує — лише пом’якшує два правила
  // для реальних прізвищ («Кононенко», «Ананьєв»; скупчення приголосних — «Ястржембський», «Мкртчян»).
  var SUFFIX = /(енко|єнко|ко|чук|щук|юк|ук|ський|цький|зький|ська|цька|зька|ак|як|ик|ник|ич|іч|ович|евич|ов|ев|єв|ова|ева|єва|ин|ін|іна|ина|ян|янц|ий|ій|ая|яя)$/;
  var SUFFIX_CONS = /(ський|цький|зький|ська|цька|зька|ян|янц)$/;
  // Імена: реальні імена, які формально схожі на повтор складів («Лілія» — «лілі»). Для них пропускаємо лише правило повтору.
  var NAME_REPEAT_OK = ['лілія', 'ліля', 'ліліана', 'лилия', 'лиля', 'лилиана', 'нана', 'зизи', 'зізі', 'ляля', 'тата', 'аліна', 'алина', 'варвара', 'барбара', 'ананій', 'ананий'];

  // Міста й села: типові закінчення назв населених пунктів. Так само лише пом’якшують два правила
  // («Мамаївці», «Тетерів» — повтор складу; «Дністровськ» — скупчення приголосних).
  var CITY_SUFFIX = /(ськ|цьк|зьк|ське|цьке|ів|їв|ове|еве|єве|ине|не|ка|ець|иця|івка|ївка|ичі|ці|ин|опіль|піль|поль|град|город|горськ|ище|еччя|ччя|ки|ди|ни|ри|ник)$/;
  // реальні назви, що формально схожі на випадковий набір («Жовква» — «вкв»)
  var CITY_OK = ['жовква'];
  var CITY_BLACK = ['місто', 'город', 'село', 'смт', 'селище', 'немає', 'нема', 'україна', 'украина', 'область', 'район', 'містечко'];

  var RE_CONS3 = new RegExp('[' + CONS + ']{4,}');   // 4+ приголосних поспіль
  var RE_CONS5 = new RegExp('[' + CONS + ']{6,}');   // для «-ський», «-ян» — до 5
  var RE_CVC = new RegExp('([' + CONS + '])[' + CONS + ']\\1');   // «прп», «рпр»
  var RE_BAD_START = new RegExp('^[рлй][бгґджзкпстфхцчшщ]');      // «рпопор» — так слово не починається

  /** true — частина імені/прізвища (між дефісами) схожа на випадковий набір літер. kind: 'first' | 'last' */
  function isGibberish(part, kind) {
    var s = String(part).toLowerCase().replace(/'/g, '');
    if (s.length < 2) return true;
    if (BLACK.indexOf(s) >= 0 || BLACK_START.test(s)) return true;
    if (!VOWEL.test(s)) return true;                         // хоча б одна голосна
    if (/(.)\1\1/.test(s)) return true;                      // «ааа», «ввв»
    var last = kind === 'last', city = kind === 'city';
    if (city && CITY_BLACK.indexOf(s) >= 0) return true;
    if (city && CITY_OK.indexOf(s) >= 0) return false;
    var repeatOk = city ? CITY_SUFFIX.test(s) : last ? SUFFIX.test(s) : NAME_REPEAT_OK.indexOf(s) >= 0;
    if (!repeatOk && (/^(..)\1+$/.test(s) || /(.{3,})\1/.test(s))) return true;   // «лала», «пропро»
    if (!repeatOk && /(..)\1/.test(s)) return true;          // «вывы» в «апсавывы»
    var consOk = city ? CITY_SUFFIX.test(s) : last && SUFFIX_CONS.test(s);
    if ((consOk ? RE_CONS5 : RE_CONS3).test(s)) return true;  // «прпаор», «рпопор»
    if (RE_CVC.test(s)) return true;
    if (RE_BAD_START.test(s)) return true;
    if (/^[ьъы]/.test(s)) return true;
    if (/[аеєиіїоуюяё]{3,}/.test(s)) return true;            // 3 голосні поспіль
    var uniq = {}; for (var i = 0; i < s.length; i++) uniq[s[i]] = 1;
    var u = Object.keys(uniq).length;
    if ((!(kind === 'first' && repeatOk) && s.length >= 6 && u <= 3) || (s.length >= 8 && (repeatOk ? u / s.length < 0.4 : u * 2 <= s.length))) return true;   // «апорпаопрор»
    for (var k = 0; k < KB_SEQ.length; k++) if (s.indexOf(KB_SEQ[k]) >= 0) return true;    // «фіва», «олдж»
    return false;
  }

  var TEXT = {
    first: { empty: 'Вкажіть ім’я', len: 'Ім’я — від 2 до 40 символів', digits: 'Ім’я не може містити цифр',
      space: 'Без пробілів: подвійне ім’я пишіть через дефіс, наприклад «Анна-Марія»', bad: 'Введіть справжнє ім’я (без випадкового набору літер)' },
    last: { empty: 'Вкажіть прізвище', len: 'Прізвище — від 2 до 40 символів', digits: 'Прізвище не може містити цифр',
      space: 'Без пробілів: подвійне прізвище пишіть через дефіс, наприклад «Коваленко-Шевчук»', bad: 'Введіть справжнє прізвище (без випадкового набору літер)' }
  };

  function validate(raw, kind) {
    var T = TEXT[kind];
    var v = String(raw == null ? '' : raw).trim().replace(/[’ʼ`´]/g, "'");
    if (!v) return T.empty;
    if (v.length < 2 || v.length > 40) return T.len;
    if (/\s/.test(v)) return T.space;
    if (/\d/.test(v)) return T.digits;
    if (!new RegExp("^[" + CYR + "'\\-]+$").test(v)) return 'Лише українські або російські літери, дефіс і апостроф';
    if (/^['\-]|['\-]$/.test(v) || /--|''|-'|'-/.test(v)) return 'Дефіс і апостроф — лише між літерами';
    var parts = v.split('-');
    for (var i = 0; i < parts.length; i++) if (isGibberish(parts[i], kind)) return T.bad;
    return '';
  }
  function validateFirstName(v) { return validate(v, 'first'); }
  function validateSurname(v) { return validate(v, 'last'); }
  validateFirstName.MESSAGE = TEXT.first.bad;
  validateSurname.MESSAGE = TEXT.last.bad;

  /** Назва міста, яку людина ввела вручну (до вибору зі списку Нової Пошти).
   *  Пробіли між словами дозволені («Біла Церква»), решта правил — як для імені/прізвища. */
  var CITY_MSG = 'Введіть справжню назву міста (без випадкового набору літер)';
  function validateCity(raw) {
    var v = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().replace(/[’ʼ`´]/g, "'");
    if (!v) return 'Вкажіть місто';
    if (v.length < 2 || v.length > 50) return 'Назва міста — від 2 до 50 символів';
    if (/\d/.test(v)) return 'Назва міста не може містити цифр';
    if (!new RegExp("^[" + CYR + "' \\-]+$").test(v)) return 'Лише українські або російські літери, пробіл, дефіс і апостроф';
    if (/^['\-]|['\-]$/.test(v) || /--|''|-'|'-| -|- | '|' /.test(v)) return 'Дефіс і апостроф — лише між літерами';
    var words = v.split(/[ \-]/);
    for (var i = 0; i < words.length; i++) if (isGibberish(words[i], 'city')) return CITY_MSG;
    return '';
  }
  validateCity.MESSAGE = CITY_MSG;

  return { validateFirstName: validateFirstName, validateSurname: validateSurname, validateCity: validateCity, isGibberish: isGibberish };
});
