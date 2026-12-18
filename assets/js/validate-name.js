/*!
 * Перевірка полів «Ім’я» та «Прізвище» для форми замовлення WINTER GEAR.
 *   validateFirstName(value) / validateSurname(value) → '' якщо значення правдоподібне, або текст помилки українською.
 * Працює в браузері (window.validateFirstName, window.validateSurname), у Node (module.exports)
 * і в Google Apps Script (глобальні функції).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.validateFirstName = api.validateFirstName; root.validateSurname = api.validateSurname; root.NameValidation = api; }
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
  var NAME_REPEAT_OK = ['лілія', 'ліля', 'ліліана', 'лилия', 'лиля', 'лилиана', 'нана', 'зизи', 'зізі', 'ляля', 'тата', 'аліна', 'алина'];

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
    var last = kind !== 'first';
    var repeatOk = last ? SUFFIX.test(s) : NAME_REPEAT_OK.indexOf(s) >= 0;
    if (!repeatOk && (/^(..)\1+$/.test(s) || /(.{3,})\1/.test(s))) return true;   // «лала», «пропро»
    if (!repeatOk && /(..)\1/.test(s)) return true;          // «вывы» в «апсавывы»
    if ((last && SUFFIX_CONS.test(s) ? RE_CONS5 : RE_CONS3).test(s)) return true;  // «прпаор», «рпопор»
    if (RE_CVC.test(s)) return true;
    if (RE_BAD_START.test(s)) return true;
    if (/^[ьъы]/.test(s)) return true;
    if (/[аеєиіїоуюяё]{3,}/.test(s)) return true;            // 3 голосні поспіль
    var uniq = {}; for (var i = 0; i < s.length; i++) uniq[s[i]] = 1;
    var u = Object.keys(uniq).length;
    if ((s.length >= 6 && u <= 3) || (s.length >= 8 && u / s.length < 0.4)) return true;   // «апорпаопрор»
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

  return { validateFirstName: validateFirstName, validateSurname: validateSurname, isGibberish: isGibberish };
});
