/*!
 * validateSurname(value) — перевірка поля «Прізвище» для форми замовлення WINTER GEAR.
 * Повертає '' якщо прізвище правдоподібне, або текст помилки українською.
 * Працює в браузері (window.validateSurname), у Node (module.exports) і в Google Apps Script (глобальна функція).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.validateSurname = factory();
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  var MSG = 'Введіть справжнє прізвище (без випадкового набору літер)';
  var CYR = 'а-яА-ЯёЁґҐєЄіІїЇьЬъЪ';
  var CONS = 'бвгґджзйклмнпрстфхцчшщ';
  var VOWEL = /[аеєиіїоуюяёыэ]/;
  // очевидні фейки та розкладковий мотлох
  var BLACK = ['тест', 'тестов', 'тестовий', 'test', 'qwe', 'asd', 'zxc', 'йцу', 'йцук', 'йцукен', 'фыв', 'фыва', 'фів', 'фіва', 'ячс', 'ячсм',
    'абв', 'абвг', 'абвгд', 'прізвище', 'фамилия', 'фамілія', 'none', 'null', 'нет', 'ні', 'немає', 'нема', 'анонім', 'аноним', 'пупкин', 'пупкін', 'хз'];
  var BLACK_START = /^(тест|йцу|фыв|фів|ячс|абвг|прізвищ|фамил|фаміл)/;
  // 4 сусідні клавіші поспіль у рядку клавіатури (укр./рос. розкладки)
  var KB_ROWS = ['йцукенгшщзхї', 'фівапролджє', 'ячсмитьбю', 'йцукенгшщзхъ', 'фывапролджэ'];
  var KB_SEQ = [];
  KB_ROWS.forEach(function (r) { for (var i = 0; i + 4 <= r.length; i++) KB_SEQ.push(r.slice(i, i + 4)); });
  // м’яка перевірка: типові закінчення українських і поширених прізвищ.
  // Нічого не блокує — лише пом’якшує два правила для реальних прізвищ («Кононенко», «Ястржембський», «Мкртчян»).
  var SUFFIX = /(енко|єнко|ко|чук|щук|юк|ук|ський|цький|зький|ська|цька|зька|ак|як|ик|ник|ич|іч|ович|евич|ов|ев|єв|ова|ева|єва|ин|ін|іна|ина|ян|янц|ий|ій|ая|яя)$/;

  // скупчення приголосних (до 5) дозволяємо лише для «-ський/-цький/-зький» і вірменських «-ян»: «Ястржембський», «Мкртчян»
  var SUFFIX_CONS = /(ський|цький|зький|ська|цька|зька|ян|янц)$/;
  var RE_CONS3 = new RegExp('[' + CONS + ']{4,}');   // 4+ приголосних поспіль
  var RE_CONS5 = new RegExp('[' + CONS + ']{6,}');   // для слів із типовим закінченням — до 5
  var RE_CVC = new RegExp('([' + CONS + '])[' + CONS + ']\\1');   // «прп», «рпр»
  var RE_BAD_START = new RegExp('^[рлй][бгґджзкпстфхцчшщ]');      // «рпопор» — так слово не починається

  /** true — частина прізвища (між дефісами) схожа на випадковий набір літер */
  function isGibberish(part) {
    var s = String(part).toLowerCase().replace(/'/g, '');
    if (s.length < 2) return true;
    if (BLACK.indexOf(s) >= 0 || BLACK_START.test(s)) return true;
    if (!VOWEL.test(s)) return true;                         // хоча б одна голосна
    if (/(.)\1\1/.test(s)) return true;                      // «ааа», «ввв»
    if (/^(..)\1+$/.test(s) || /(.{3,})\1/.test(s)) return true;   // «лала», «пропро»
    var known = SUFFIX.test(s);
    if (!known && /(..)\1/.test(s)) return true;             // «вывы» в «апсавывы»
    if ((SUFFIX_CONS.test(s) ? RE_CONS5 : RE_CONS3).test(s)) return true;  // «прпаор», «рпопор», «Прсткович»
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

  function validateSurname(raw) {
    var v = String(raw == null ? '' : raw).trim().replace(/[’ʼ`´]/g, "'");
    if (!v) return 'Вкажіть прізвище';
    if (v.length < 2 || v.length > 40) return 'Прізвище — від 2 до 40 символів';
    if (/\s/.test(v)) return 'Без пробілів: подвійне прізвище пишіть через дефіс, наприклад «Коваленко-Шевчук»';
    if (/\d/.test(v)) return 'Прізвище не може містити цифр';
    if (!new RegExp("^[" + CYR + "'\\-]+$").test(v)) return 'Лише українські або російські літери, дефіс і апостроф';
    if (/^['\-]|['\-]$/.test(v) || /--|''|-'|'-/.test(v)) return 'Дефіс і апостроф — лише між літерами';
    var parts = v.split('-');
    for (var i = 0; i < parts.length; i++) if (isGibberish(parts[i])) return MSG;
    return '';
  }
  validateSurname.MESSAGE = MSG;
  validateSurname.isGibberish = isGibberish;
  return validateSurname;
});
