/* PizzaCalc: a pizza dough calculator.

   The first half is the arithmetic, kept free of the DOM so it can be
   tested on its own. The second half is the window that desktop.js opens.

   Dough quantities are exact baker's maths. Yeast amounts and bake times
   are rules of thumb and are labelled as such in the program. */
(function (root) {
  'use strict';

  var OZ = 28.3495;

  // Baker's percentages are relative to total flour weight. "tf" is the
  // thickness factor: ounces of dough per square inch of pizza.
  var STYLES = {
    ny: { name: 'New York', shape: 'round', size: 14, tf: 0.085, hydration: 63, salt: 2.5, oil: 2, sugar: 1.5,
      protein: [12.7, 13.5, 14.5], idealTemp: [500, 550] },
    neapolitan: { name: 'Neapolitan', shape: 'round', size: 12, tf: 0.081, hydration: 62, salt: 2.8, oil: 0, sugar: 0,
      protein: [11.5, 12.5, 13.5], idealTemp: [800, 950] },
    tavern: { name: 'Tavern thin crust', shape: 'round', size: 14, tf: 0.065, hydration: 52, salt: 2, oil: 4, sugar: 1.5,
      protein: [10.5, 11.5, 12.5], idealTemp: [475, 500] },
    detroit: { name: 'Detroit', shape: 'pan', pan: [10, 14], tf: 0.121, hydration: 72, salt: 2.2, oil: 1.5, sugar: 0,
      protein: [12.5, 13.5, 14.5], idealTemp: [500, 550] },
    sicilian: { name: 'Sicilian / grandma', shape: 'pan', pan: [13, 18], tf: 0.13, hydration: 68, salt: 2.3, oil: 3, sugar: 1,
      protein: [12, 13, 14], idealTemp: [450, 500] },
    roman: { name: 'Roman pan (al taglio)', shape: 'pan', pan: [13, 18], tf: 0.12, hydration: 80, salt: 2.5, oil: 2.5, sugar: 0,
      protein: [13, 14, 15], idealTemp: [500, 550] }
  };

  // Protein percentages, gathered from millers' pages and spec sheets where
  // possible, then retailers and test kitchens. "approx" (shown as ~) marks
  // a figure that is the middle of a stated range, comes from a forum, or
  // had conflicting sources. Lots vary, so the bag or spec sheet in your
  // kitchen is the better authority; "Other" takes any number.
  function F(brand, id, name, protein, approx, generic) {
    return { brand: brand, id: id, name: name, protein: protein, approx: !!approx, generic: !!generic };
  }
  var KA = 'King Arthur', GM = 'General Mills', GOLD = 'Gold Medal', CAPUTO = 'Caputo', CM = 'Central Milling';
  var FLOURS = [
    F(KA, 'ka-ap', 'All-Purpose', 11.7),
    F(KA, 'ka-bread', 'Bread', 12.7),
    F(KA, 'ka-hg', 'High-Gluten', 14.2),
    F(KA, 'ka-00', '00 Pizza', 11.0),
    F(KA, 'ka-org-bread', 'Organic Bread', 12.7),
    F(KA, 'ka-ww', 'Whole Wheat', 13.2),
    F(KA, 'ka-www', 'White Whole Wheat', 12.2, true),
    F(KA, 'ka-lancelot', 'Sir Lancelot', 14.0),
    F(KA, 'ka-galahad', 'Sir Galahad', 11.7),
    F(KA, 'ka-patent', 'Special Patent', 12.7),

    F(GM, 'all-trumps', 'All Trumps (bromated or unbromated)', 14.2),
    F(GM, 'gm-remarkable', 'Remarkable', 13.6),
    F(GM, 'gm-full-strength', 'Full Strength', 12.6),
    F(GM, 'gm-superlative', 'Superlative', 12.6, true),
    F(GM, 'gm-harvest-king', 'Harvest King', 12.0),
    F(GM, 'gm-neapolitan', 'Neapolitan', 12.0),

    F(GOLD, 'gm-ap', 'All-Purpose', 10.5),
    F(GOLD, 'gm-bread', 'Better for Bread', 12.0, true),

    F(CAPUTO, 'caputo-pizzeria', 'Pizzeria (blue)', 12.5),
    F(CAPUTO, 'caputo-cuoco', "Chef's / Cuoco / Saccorosso (red)", 13.0, true),
    F(CAPUTO, 'caputo-classica', 'Classica', 12.0),
    F(CAPUTO, 'caputo-nuvola', 'Nuvola', 12.5),
    F(CAPUTO, 'caputo-nuvola-super', 'Nuvola Super', 13.5),
    F(CAPUTO, 'caputo-manitoba', 'Manitoba Oro', 14.0),
    F(CAPUTO, 'caputo-americana', 'Americana', 14.25, true),
    F(CAPUTO, 'caputo-americana-super', 'Americana Super', 15.25),
    F(CAPUTO, 'caputo-tipo1', 'Tipo 1', 13.0, true),
    F(CAPUTO, 'caputo-semola', 'Semola Rimacinata', 12.5, true),

    F('Other Italian', 'stagioni-napoletana', 'Le 5 Stagioni Napoletana', 13.0, false, true),
    F('Other Italian', 'stagioni-superiore', 'Le 5 Stagioni Superiore', 13.0, false, true),
    F('Other Italian', 'polselli-classica', 'Polselli Classica', 12.0, true, true),
    F('Other Italian', 'polselli-super', 'Polselli Super', 15.5, true, true),
    F('Other Italian', 'grassi-00', 'Molino Grassi 00', 12.0, false, true),
    F('Other Italian', 'petra-5063', 'Petra 5063', 12.7, false, true),
    F('Other Italian', 'petra-0102hp', 'Petra 0102 HP', 13.5, false, true),
    F('Other Italian', 'dallagiovanna-napoletana', 'Dallagiovanna La Napoletana', 12.0, true, true),
    F('Other Italian', 'pasini-verde', 'Molino Pasini Verde', 12.6, true, true),

    F(CM, 'cm-high-mountain', 'Organic High Mountain', 13.5),
    F(CM, 'cm-00-normal', 'Organic Type 00 Normal', 11.2),
    F(CM, 'cm-abc-plus', 'Artisan Bakers Craft Plus', 11.5, true),
    F(CM, 'cm-gemignani', 'Tony Gemignani Type 00', 14.0, true),

    F('Other American', 'brm-artisan', "Bob's Red Mill Artisan Bread", 13.0, true, true),
    F('Other American', 'brm-ap', "Bob's Red Mill All-Purpose", 11.0, true, true),
    F('Other American', 'pillsbury-ap', 'Pillsbury Best All-Purpose', 10.5, true, true),
    F('Other American', 'heckers-ap', 'Heckers / Ceresota All-Purpose', 11.55, true, true),
    F('Other American', 'tj-ap', "Trader Joe's All-Purpose", 11.8, true, true),
    F('Other American', 'white-lily-ap', 'White Lily All-Purpose', 7.75, true, true),
    F('Other American', 'kyrol', 'Ardent Mills Kyrol', 14.0, true, true),
    F('Other American', 'power', 'Grain Craft / Pendleton Power', 13.0, true, true),
    F('Other American', 'bouncer', 'Bay State Bouncer', 13.8, true, true),
    F('Other American', 'giustos-hp', "Giusto's High Performer", 13.25, true, true),

    F('British', 'shipton-no4', 'Shipton Mill Strong White No. 4', 12.0, false, true),
    F('British', 'marriages-strong', "Marriage's Premier Strong White", 13.0, false, true),

    F('Additions (typical values)', 'vwg', 'Vital wheat gluten', 75, true, true),
    F('Additions (typical values)', 'whole-wheat', 'Whole wheat', 14.0, true, true),
    F('Additions (typical values)', 'semolina', 'Semolina / durum', 13.0, true, true),
    F('Additions (typical values)', 'spelt', 'Whole spelt', 12.0, true, true),
    F('Additions (typical values)', 'rye', 'Dark rye', 10.0, true, true),

    { id: 'custom', name: 'Other (enter protein)', protein: 12.0, custom: true }
  ];

  var YEASTS = {
    idy: { name: 'Instant dry yeast', factor: 1, gPerTsp: 3.1 },
    ady: { name: 'Active dry yeast', factor: 1.33, gPerTsp: 2.8 },
    fresh: { name: 'Fresh (cake) yeast', factor: 3, gPerTsp: 0 }
  };

  var PREFERMENTS = {
    none: { name: 'None' },
    poolish: { name: 'Poolish', hydration: 100, share: 20, yeast: 0.1, hours: 14,
      note: 'Mix 12 to 16 hours ahead and leave at room temperature until bubbly and just starting to recede.' },
    biga: { name: 'Biga', hydration: 50, share: 30, yeast: 0.33, hours: 17,
      note: 'Mix 16 to 18 hours ahead, loosely, and leave somewhere cool (about 64 F / 18 C).' },
    sourdough: { name: 'Sourdough starter', hydration: 100, share: 12, yeast: 0, hours: 6,
      note: 'Feed the starter 4 to 8 hours ahead and use it at its peak. Timing depends on your starter.' }
  };

  // Instant dry yeast, as a percentage of flour, for a given number of
  // hours. Starting points gathered from common practice, not a law.
  var YEAST_ROOM = [[2, 1.0], [4, 0.4], [8, 0.13], [12, 0.07], [24, 0.025], [48, 0.008]];
  var YEAST_COLD = [[12, 0.9], [24, 0.6], [48, 0.35], [72, 0.22], [96, 0.15], [120, 0.1]];

  function interpolate(table, hours) {
    if (hours <= table[0][0]) return table[0][1];
    var last = table[table.length - 1];
    if (hours >= last[0]) return last[1];
    for (var i = 1; i < table.length; i++) {
      if (hours <= table[i][0]) {
        var a = table[i - 1], b = table[i];
        var t = (Math.log(hours) - Math.log(a[0])) / (Math.log(b[0]) - Math.log(a[0]));
        return Math.exp(Math.log(a[1]) + t * (Math.log(b[1]) - Math.log(a[1])));
      }
    }
    return last[1];
  }

  function yeastPercent(method, hours, roomTempF) {
    if (method === 'cold') return interpolate(YEAST_COLD, hours);
    // Yeast works roughly twice as fast for every 15 F of warmth.
    return interpolate(YEAST_ROOM, hours) * Math.pow(2, (70 - roomTempF) / 15);
  }

  function area(shape, size, pan) {
    if (shape === 'pan') return pan[0] * pan[1];
    return Math.PI * size * size / 4;
  }

  function blendProtein(rows) {
    var total = 0, protein = 0;
    rows.forEach(function (r) { total += r.percent; protein += r.percent * r.protein; });
    return total > 0 ? protein / total : 0;
  }

  // Set the shares of the weakest and strongest flours so the blend lands
  // on the target; any other rows keep the share they already have.
  function blendToTarget(rows, target) {
    if (rows.length < 2) return { ok: false, reason: 'Add a second flour to blend.' };
    var lo = rows[0], hi = rows[0];
    rows.forEach(function (r) { if (r.protein < lo.protein) lo = r; if (r.protein > hi.protein) hi = r; });
    if (lo === hi || hi.protein === lo.protein) return { ok: false, reason: 'These flours have the same protein, so blending changes nothing.' };
    var fixedShare = 0, fixedProtein = 0;
    rows.forEach(function (r) { if (r !== lo && r !== hi) { fixedShare += r.percent; fixedProtein += r.percent * r.protein; } });
    if (fixedShare >= 100) return { ok: false, reason: 'The other flours already add up to 100%.' };
    var free = 100 - fixedShare;
    // lo.p * (free - x) + hi.p * x + fixedProtein = target * 100
    var x = (target * 100 - fixedProtein - lo.protein * free) / (hi.protein - lo.protein);
    var clamped = Math.max(0, Math.min(free, x));
    hi.percent = Math.round(clamped * 10) / 10;
    lo.percent = Math.round((free - hi.percent) * 10) / 10;
    if (Math.abs(clamped - x) > 0.05) {
      return { ok: false, reason: 'These flours cannot reach ' + target + '% protein. This is as close as they get.' };
    }
    return { ok: true };
  }

  function bakeAdvice(styleId, surface, tempF) {
    var style = STYLES[styleId];
    var pan = style.shape === 'pan';
    var lines = [];
    var BASE = {
      ny: { steel: [5, 7], stone: [7, 9], sheet: [10, 13] },
      neapolitan: { steel: [4, 6], stone: [5, 8], sheet: [8, 11] },
      tavern: { steel: [6, 8], stone: [8, 10], sheet: [10, 14] },
      detroit: { steel: [11, 14], stone: [12, 15], sheet: [13, 17] },
      sicilian: { steel: [14, 18], stone: [15, 20], sheet: [18, 24] },
      roman: { steel: [12, 16], stone: [13, 17], sheet: [15, 20] }
    };

    if (surface === 'pizzaoven') {
      if (pan) {
        lines.push('Pan pizza suits a kitchen oven better than a pizza oven. If you use one, hold it near 550 F and turn the pan often.');
        lines.push('Expect roughly 10 to 14 minutes.');
      } else if (tempF >= 800) {
        lines.push('Heat the oven until the floor reads ' + tempF + ' F, about 20 to 30 minutes.');
        lines.push('Bake 60 to 90 seconds, turning every 20 seconds.');
      } else if (tempF >= 650) {
        lines.push('Heat the oven until the floor reads ' + tempF + ' F, about 20 to 30 minutes.');
        lines.push('Bake 2 to 3 minutes, turning two or three times.');
      } else {
        lines.push('Heat the oven until the floor reads ' + tempF + ' F, about 20 minutes.');
        lines.push('Bake 3 to 5 minutes, turning two or three times.');
      }
      if (styleId === 'ny' && tempF > 700) lines.push('New York dough has sugar and oil, which scorch above about 700 F. Turn the flame down after launching.');
      return { lines: lines, preheat: 30 };
    }

    var range = BASE[styleId][surface];
    var scale = tempF <= 550 ? 1 + (550 - tempF) / 50 * 0.22 : 1 - Math.min(0.2, (tempF - 550) / 50 * 0.1);
    var lo = Math.max(1, Math.round(range[0] * scale)), hi = Math.max(2, Math.round(range[1] * scale));
    var preheat = surface === 'steel' ? 45 : surface === 'stone' ? 60 : 20;

    if (surface === 'steel') {
      lines.push('Preheat the steel at ' + tempF + ' F for 45 to 60 minutes, ' + (pan ? 'on the lowest rack.' : 'on a rack in the upper third.'));
    } else if (surface === 'stone') {
      lines.push('Preheat the stone at ' + tempF + ' F for a full 60 minutes, ' + (pan ? 'on the lowest rack.' : 'on a rack in the upper third.'));
    } else {
      lines.push('Preheat the oven to ' + tempF + ' F for 20 minutes' + (pan ? ' with a rack in the lowest position.' : ' with an upturned sheet pan on the lowest rack.'));
    }

    if (pan) {
      lines.push(surface === 'sheet' ? 'Bake the pan on the lowest rack so the bottom browns.' : 'Set the pan straight on the hot ' + surface + ' for a crisp, fried bottom.');
    } else if (surface === 'sheet') {
      lines.push('Slide the pizza onto the hot upturned pan, on parchment if you like.');
    } else {
      lines.push('Launch directly onto the ' + surface + '.');
    }

    lines.push('Bake about ' + lo + ' to ' + hi + ' minutes, turning once halfway.');

    if (surface === 'steel') {
      lines.push('A steel passes heat into the dough much faster than a stone, so the bottom finishes first. ' +
        (pan ? 'If the top lags, move the pan up a rack for the last few minutes.' : 'Switch to the broiler for the last 1 to 2 minutes to catch the top up.'));
    } else if (surface === 'stone' && !pan) {
      lines.push('A stone browns the bottom more gently than a steel, so the top and bottom usually finish together.');
    } else if (surface === 'sheet' && !pan) {
      lines.push('Without a steel or stone the bottom will be paler. Bake low in the oven and give it the full time.');
    }

    if (styleId === 'neapolitan') {
      lines.push('A kitchen oven cannot reach Neapolitan temperatures, so this bakes for minutes, not seconds, and dries out. Adding 1 to 2% oil and 1% sugar, or choosing New York style, gives a better result at ' + tempF + ' F.');
    }
    if (tempF > style.idealTemp[1] && styleId !== 'neapolitan') {
      lines.push(style.name + ' bakes best around ' + style.idealTemp[0] + ' to ' + style.idealTemp[1] + ' F. At ' + tempF + ' F watch the top and bottom for scorching.');
    }
    if (tempF < style.idealTemp[0] && styleId !== 'neapolitan') {
      lines.push(style.name + ' likes ' + style.idealTemp[0] + ' to ' + style.idealTemp[1] + ' F. At ' + tempF + ' F expect a paler, slightly drier crust.');
    }
    return { lines: lines, preheat: preheat };
  }

  function compute(input) {
    var style = STYLES[input.style];
    var warnings = [];
    var a = area(input.shape, input.size, input.pan);
    var ballG = a * input.tf * OZ;
    var totalDough = ballG * input.quantity;

    var pref = PREFERMENTS[input.preferment];
    var sourdough = input.preferment === 'sourdough';
    var idy = sourdough ? 0 : yeastPercent(input.method, input.hours, input.roomTempF);
    var share = input.preferment === 'none' ? 0 : input.prefShare / 100;

    // Yeast that goes into the final dough, as instant-dry-equivalent % of
    // total flour. A preferment carries its own small dose.
    var finalIdy = idy * (1 - share);
    var prefIdy = input.preferment === 'none' ? 0 : pref.yeast * share;
    var yeastType = YEASTS[input.yeast];
    var yeastPct = (finalIdy + prefIdy) * yeastType.factor;

    var sum = 100 + input.hydration + input.salt + input.oil + input.sugar + yeastPct;
    var flour = totalDough / sum * 100;
    var water = flour * input.hydration / 100;
    var salt = flour * input.salt / 100;
    var oil = flour * input.oil / 100;
    var sugar = flour * input.sugar / 100;
    var yeastFinal = flour * finalIdy / 100 * yeastType.factor;
    var yeastPref = flour * prefIdy / 100 * yeastType.factor;

    var blendTotal = 0;
    input.flours.forEach(function (r) { blendTotal += r.percent; });
    var flours = input.flours.filter(function (r) { return r.percent > 0; }).map(function (r) {
      return { name: r.name, protein: r.protein, percent: r.percent, grams: blendTotal > 0 ? flour * r.percent / blendTotal : 0 };
    });
    var protein = blendProtein(input.flours);
    if (Math.abs(blendTotal - 100) > 0.05) warnings.push('The flour blend adds up to ' + (Math.round(blendTotal * 10) / 10) + '%, not 100%. Amounts below are scaled to fit.');
    if (protein < style.protein[0]) warnings.push('This blend is ' + protein.toFixed(1) + '% protein, on the weak side for ' + style.name + ' (' + style.protein[0] + ' to ' + style.protein[2] + '%). Expect a softer, less chewy crust that tears more easily when stretched.');
    if (protein > style.protein[2]) warnings.push('This blend is ' + protein.toFixed(1) + '% protein, stronger than ' + style.name + ' needs (' + style.protein[0] + ' to ' + style.protein[2] + '%). Expect a tougher, chewier crust that fights back when stretched.');

    var preferment = null, finalDough = { flour: flour, water: water };
    if (input.preferment !== 'none') {
      var pf = flour * share, pw = pf * pref.hydration / 100;
      if (pw > water) {
        warnings.push('The preferment needs more water than the whole recipe has. Lower its share or raise the hydration.');
        pw = water;
      }
      preferment = { name: pref.name, flour: pf, water: pw, yeast: yeastPref, hours: pref.hours, note: pref.note, hydration: pref.hydration };
      finalDough = { flour: flour - pf, water: water - pw };
    }

    if (input.hydration > 75 && style.shape === 'round') warnings.push('Above 75% hydration a round pizza is hard to shape and launch. Use plenty of bench flour or drop the hydration.');
    if (input.method === 'cold' && input.hours < 12) warnings.push('A cold ferment under 12 hours barely gets going. Use room temperature for short schedules.');
    if (input.method === 'room' && input.hours > 24) warnings.push('More than 24 hours at room temperature needs so little yeast that it is hard to measure. A cold ferment is easier to control.');
    if (sourdough) warnings.push('With a sourdough starter there is no added yeast, and rise time depends on your starter and kitchen. Treat the schedule as a guide.');

    var bake = bakeAdvice(input.style, input.surface, input.tempF);

    // Hours before baking, largest first.
    var schedule = [];
    var mixAt = input.hours + 0.5;
    if (preferment) schedule.push([mixAt + preferment.hours, sourdough ? 'Feed the starter.' : 'Mix the ' + preferment.name.toLowerCase() + '.']);
    schedule.push([mixAt, 'Mix the dough, rest 20 minutes, then knead until smooth.']);
    if (input.method === 'cold') {
      schedule.push([mixAt - 1, 'Divide, ball' + (style.shape === 'pan' ? '' : ' tightly') + ', cover and refrigerate.']);
      schedule.push([2, 'Take the dough out of the fridge to warm up.']);
    } else {
      var ballAt = Math.min(input.hours * 0.5, Math.max(2, input.hours / 3));
      schedule.push([ballAt, 'Divide and ball, then cover and leave at room temperature.']);
    }
    if (style.shape === 'pan') schedule.push([1.5, 'Oil the pan, press the dough out, and let it relax and rise in the pan.']);
    schedule.push([bake.preheat / 60, 'Start preheating the oven.']);
    schedule.push([0, 'Shape, top and bake.']);
    schedule.sort(function (x, y) { return y[0] - x[0]; });

    return {
      area: a, ballG: ballG, totalDough: totalDough, protein: protein,
      totals: { flour: flour, water: water, salt: salt, oil: oil, sugar: sugar, yeast: yeastFinal + yeastPref },
      yeastFinal: yeastFinal, yeastPct: yeastPct, yeastType: yeastType,
      flours: flours, preferment: preferment, finalDough: finalDough,
      bake: bake, schedule: schedule, warnings: warnings
    };
  }

  // ------------------------------------------------------- formatting

  function grams(g) {
    if (g <= 0) return '0 g';
    if (g < 1) return g.toFixed(2) + ' g';
    if (g < 20) return g.toFixed(1) + ' g';
    return Math.round(g) + ' g';
  }

  function pad(label, value, width) {
    var dots = Math.max(2, width - label.length - value.length);
    return label + ' ' + new Array(dots).join('.') + ' ' + value;
  }

  function when(hoursBefore, bakeAt) {
    if (bakeAt) {
      var d = new Date(bakeAt.getTime() - hoursBefore * 3600000);
      var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      var h = d.getHours(), m = d.getMinutes();
      var ampm = h >= 12 ? 'pm' : 'am';
      h = h % 12 || 12;
      return days[d.getDay()] + ' ' + h + ':' + (m < 10 ? '0' : '') + m + ' ' + ampm;
    }
    if (hoursBefore === 0) return 'Bake time';
    if (hoursBefore < 1.5) return Math.round(hoursBefore * 60) + ' min before';
    return (Math.round(hoursBefore * 2) / 2) + ' h before';
  }

  function wrap(text, width, indent) {
    var words = text.split(' '), lines = [], line = '';
    words.forEach(function (w) {
      if ((line + ' ' + w).trim().length > width) { lines.push(line); line = w; }
      else line = (line + ' ' + w).trim();
    });
    if (line) lines.push(line);
    return lines.join('\n' + indent);
  }

  function report(input, r) {
    var W = 44, out = [];
    var style = STYLES[input.style];
    var sizeText = input.shape === 'pan' ? input.pan[0] + ' x ' + input.pan[1] + ' in pan' : input.size + ' in round';
    out.push('PIZZACALC 1.0  -  ' + style.name.toUpperCase());
    out.push(input.quantity + ' x ' + sizeText);
    out.push(pad('Dough per pizza', grams(r.ballG) + ' (' + (r.ballG / OZ).toFixed(1) + ' oz)', W));
    out.push(pad('Flour protein', r.protein.toFixed(1) + '%', W));
    out.push('');

    function yeastLine(g) {
      var t = r.yeastType;
      var tsp = '';
      if (g > 0 && g < 0.3) tsp = ' (a pinch)';
      else if (t.gPerTsp && g > 0) tsp = ' (~' + (g / t.gPerTsp).toFixed(g / t.gPerTsp < 1 ? 2 : 1) + ' tsp)';
      return pad(t.name, grams(g) + tsp, W);
    }

    if (r.preferment) {
      var p = r.preferment;
      out.push(p.name.toUpperCase() + ' (' + p.hydration + '% hydration)');
      out.push(pad('Flour (from the blend)', grams(p.flour), W));
      out.push(pad('Water', grams(p.water), W));
      if (input.preferment === 'sourdough') out.push('  = ' + grams(p.flour + p.water) + ' of ripe starter');
      else out.push(yeastLine(p.yeast));
      out.push('');
      out.push('FINAL DOUGH');
      out.push(pad('All of the ' + p.name.toLowerCase(), grams(p.flour + p.water), W));
    } else {
      out.push('DOUGH');
    }

    var scale = r.totals.flour > 0 ? r.finalDough.flour / r.totals.flour : 0;
    r.flours.forEach(function (f) { out.push(pad(f.name, grams(f.grams * scale), W)); });
    out.push(pad('Water (' + input.hydration + '%)', grams(r.finalDough.water), W));
    out.push(pad('Salt (' + input.salt + '%)', grams(r.totals.salt), W));
    if (r.totals.oil > 0) out.push(pad('Oil (' + input.oil + '%)', grams(r.totals.oil), W));
    if (r.totals.sugar > 0) out.push(pad('Sugar (' + input.sugar + '%)', grams(r.totals.sugar), W));
    if (input.preferment !== 'sourdough') out.push(yeastLine(r.yeastFinal));
    out.push(pad('Total dough', grams(r.totalDough), W));

    out.push('');
    out.push('SCHEDULE');
    var bakeAt = input.bakeAt ? new Date(input.bakeAt) : null;
    if (bakeAt && isNaN(bakeAt.getTime())) bakeAt = null;
    r.schedule.forEach(function (s) {
      var label = when(s[0], bakeAt);
      out.push(label + new Array(Math.max(1, 16 - label.length)).join(' ') + wrap(s[1], W - 15, new Array(16).join(' ')));
    });
    if (r.preferment) out.push('\n' + wrap(r.preferment.note, W, ''));

    out.push('');
    out.push('BAKING');
    r.bake.lines.forEach(function (l) { out.push('* ' + wrap(l, W - 2, '  ')); });

    if (r.warnings.length) {
      out.push('');
      out.push('NOTES');
      r.warnings.forEach(function (l) { out.push('! ' + wrap(l, W - 2, '  ')); });
    }
    out.push('');
    out.push(wrap('Dough weights are exact. Yeast amounts and bake times are starting points; your flour, kitchen and oven will differ.', W, ''));
    return out.join('\n');
  }

  // ------------------------------------------------------- the window

  var ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true">' +
    '<path d="M16 3l13 25H3z" fill="#e0a040" stroke="#000"/><path d="M16 9l9 17H7z" fill="#ffd040"/>' +
    '<rect x="14" y="14" width="4" height="4" fill="#c02000"/><rect x="10" y="21" width="4" height="4" fill="#c02000"/><rect x="18" y="21" width="4" height="4" fill="#c02000"/>' +
    '<rect x="15" y="20" width="2" height="2" fill="#008000"/></svg>';

  function open(api) {
    var el = api.el;
    var state = {
      style: 'ny', shape: 'round', size: 14, pan: [10, 14], tf: 0.085, quantity: 2,
      hydration: 63, salt: 2.5, oil: 2, sugar: 1.5,
      yeast: 'idy', method: 'cold', hours: 48, roomTempF: 70,
      preferment: 'none', prefShare: 20,
      surface: 'steel', tempF: 550, bakeAt: '',
      flours: []
    };

    var wrapEl = el('div', 'pizza');
    var form = el('form', 'pizza-form');
    var side = el('div', 'pizza-side');
    var canvas = el('canvas', 'pizza-art');
    canvas.width = 150; canvas.height = 110;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Sketch of the pizza at the chosen size');
    var outEl = el('pre', 'pizza-out');
    outEl.tabIndex = 0;
    side.appendChild(canvas);
    side.appendChild(outEl);
    wrapEl.appendChild(form);
    wrapEl.appendChild(side);
    form.addEventListener('submit', function (e) { e.preventDefault(); });

    var uid = 0;
    function field(parent, label, control) {
      var row = el('label', 'pz-row');
      var id = 'pz' + (++uid);
      control.id = id;
      row.htmlFor = id;
      row.appendChild(el('span', null, label));
      row.appendChild(control);
      parent.appendChild(row);
      return control;
    }
    function group(title) {
      var fs = el('fieldset', 'pz-group');
      fs.appendChild(el('legend', null, title));
      form.appendChild(fs);
      return fs;
    }
    function select(options, value, onChange) {
      var s = el('select');
      options.forEach(function (o) { var opt = el('option', null, o[1]); opt.value = o[0]; s.appendChild(opt); });
      s.value = value;
      s.addEventListener('change', function () { onChange(s.value); });
      return s;
    }
    function number(value, min, max, step, onChange) {
      var n = el('input');
      n.type = 'number'; n.min = min; n.max = max; n.step = step; n.value = value;
      n.addEventListener('input', function () {
        var v = parseFloat(n.value);
        if (isNaN(v)) return;
        onChange(Math.max(min, Math.min(max, v)));
      });
      return n;
    }
    function keys(obj) { return Object.keys(obj).map(function (k) { return [k, obj[k].name]; }); }

    // ---- Pizza
    var gPizza = group('Pizza');
    var ctl = {};
    ctl.style = field(gPizza, 'Style', select(keys(STYLES), state.style, function (v) { applyStyle(v); }));
    ctl.shape = field(gPizza, 'Shape', select([['round', 'Round'], ['pan', 'Rectangular pan']], state.shape, function (v) { state.shape = v; sync(); }));
    ctl.size = field(gPizza, 'Diameter (in)', number(state.size, 6, 30, 1, function (v) { state.size = v; update(); }));
    ctl.panW = field(gPizza, 'Pan width (in)', number(state.pan[0], 4, 30, 1, function (v) { state.pan[0] = v; update(); }));
    ctl.panL = field(gPizza, 'Pan length (in)', number(state.pan[1], 4, 30, 1, function (v) { state.pan[1] = v; update(); }));
    ctl.quantity = field(gPizza, 'How many', number(state.quantity, 1, 50, 1, function (v) { state.quantity = Math.round(v); update(); }));
    ctl.tf = field(gPizza, 'Thickness (oz/sq in)', number(state.tf, 0.04, 0.2, 0.005, function (v) { state.tf = v; update(); }));

    // ---- Dough
    var gDough = group('Dough (% of flour)');
    ctl.hydration = field(gDough, 'Water', number(state.hydration, 45, 95, 1, function (v) { state.hydration = v; update(); }));
    ctl.salt = field(gDough, 'Salt', number(state.salt, 0, 5, 0.1, function (v) { state.salt = v; update(); }));
    ctl.oil = field(gDough, 'Oil', number(state.oil, 0, 10, 0.5, function (v) { state.oil = v; update(); }));
    ctl.sugar = field(gDough, 'Sugar', number(state.sugar, 0, 6, 0.5, function (v) { state.sugar = v; update(); }));

    // ---- Flour blend
    var gFlour = group('Flour blend');
    var flourRows = el('div');
    var flourInfo = el('p', 'pz-info');
    flourInfo.setAttribute('aria-live', 'polite');
    var flourBtns = el('div', 'pz-buttons');
    var addBtn = el('button', 'btn', 'Add flour');
    var blendBtn = el('button', 'btn', 'Blend to target');
    addBtn.type = 'button'; blendBtn.type = 'button';
    flourBtns.appendChild(addBtn);
    flourBtns.appendChild(blendBtn);
    gFlour.appendChild(flourRows);
    gFlour.appendChild(flourInfo);
    gFlour.appendChild(flourBtns);
    var blendMessage = '';

    function flourById(id) { return FLOURS.filter(function (f) { return f.id === id; })[0]; }
    // Brand names are left off inside a brand's own group, so put them back.
    function flourLabel(f) { return (f.brand && !f.generic ? f.brand + ' ' + f.name : f.name).replace(/ \(.*\)$/, ''); }
    function flourRow(id, percent) { var f = flourById(id); return { id: f.id, name: flourLabel(f), protein: f.protein, percent: percent }; }

    function drawFlours() {
      flourRows.textContent = '';
      state.flours.forEach(function (row, i) {
        var line = el('div', 'pz-flour');
        var s = el('select');
        var groups = {};
        FLOURS.forEach(function (f) {
          var opt = el('option', null, f.custom ? f.name : f.name + ' (' + (f.approx ? '~' : '') + f.protein + '%)');
          opt.value = f.id;
          if (!f.brand) { s.appendChild(opt); return; }
          if (!groups[f.brand]) {
            groups[f.brand] = el('optgroup');
            groups[f.brand].label = f.brand;
            s.appendChild(groups[f.brand]);
          }
          groups[f.brand].appendChild(opt);
        });
        s.value = row.id;
        s.addEventListener('change', function () {
          var f = flourById(s.value);
          row.id = f.id; row.name = f.custom ? 'Other flour' : flourLabel(f); row.protein = f.protein;
          blendMessage = '';
          drawFlours(); update();
        });
        s.setAttribute('aria-label', 'Flour ' + (i + 1));
        line.appendChild(s);
        if (flourById(row.id).custom) {
          var p = number(row.protein, 5, 80, 0.1, function (v) { row.protein = v; blendMessage = ''; update(); });
          p.setAttribute('aria-label', 'Protein percent of flour ' + (i + 1));
          p.title = 'Protein %';
          line.appendChild(p);
        }
        var pct = number(row.percent, 0, 100, 1, function (v) { row.percent = v; blendMessage = ''; update(); });
        pct.setAttribute('aria-label', 'Share of flour ' + (i + 1) + ', percent');
        line.appendChild(pct);
        line.appendChild(el('span', null, '%'));
        if (state.flours.length > 1) {
          var x = el('button', 'btn pz-x', 'X');
          x.type = 'button';
          x.setAttribute('aria-label', 'Remove flour ' + (i + 1));
          x.addEventListener('click', function () {
            state.flours.splice(i, 1);
            if (state.flours.length === 1) state.flours[0].percent = 100;
            blendMessage = '';
            drawFlours(); update();
          });
          line.appendChild(x);
        }
        flourRows.appendChild(line);
      });
      addBtn.disabled = state.flours.length >= 3;
    }

    addBtn.addEventListener('click', function () {
      // Offer a flour on the other side of the target from the current blend.
      var target = STYLES[state.style].protein[1];
      var pick = blendProtein(state.flours) >= target ? 'ka-ap' : 'all-trumps';
      if (state.flours.some(function (r) { return r.id === pick; })) pick = 'ka-bread';
      state.flours.push(flourRow(pick, 0));
      blendMessage = 'Choose the second flour, then press Blend to target.';
      drawFlours(); update();
    });

    blendBtn.addEventListener('click', function () {
      var target = STYLES[state.style].protein[1];
      var result = blendToTarget(state.flours, target);
      blendMessage = result.ok ? 'Blended to ' + target + '% protein.' : result.reason;
      drawFlours(); update();
    });

    // ---- Fermentation
    var gFerment = group('Fermentation');
    ctl.yeast = field(gFerment, 'Yeast', select(keys(YEASTS), state.yeast, function (v) { state.yeast = v; update(); }));
    ctl.method = field(gFerment, 'Where', select([['cold', 'In the fridge'], ['room', 'Room temperature']], state.method, function (v) {
      state.method = v;
      state.hours = v === 'cold' ? 48 : 8;
      ctl.hours.value = state.hours;
      sync();
    }));
    ctl.hours = field(gFerment, 'Hours', number(state.hours, 2, 120, 1, function (v) { state.hours = v; update(); }));
    ctl.roomTemp = field(gFerment, 'Room temp (F)', number(state.roomTempF, 55, 90, 1, function (v) { state.roomTempF = v; update(); }));
    ctl.preferment = field(gFerment, 'Preferment', select(keys(PREFERMENTS), state.preferment, function (v) {
      state.preferment = v;
      if (v !== 'none') { state.prefShare = PREFERMENTS[v].share; ctl.prefShare.value = state.prefShare; }
      sync();
    }));
    ctl.prefShare = field(gFerment, 'Flour in it (%)', number(state.prefShare, 5, 60, 1, function (v) { state.prefShare = v; update(); }));

    // ---- Oven
    var gOven = group('Oven');
    ctl.surface = field(gOven, 'Baking on', select([['steel', 'Baking steel'], ['stone', 'Baking stone'], ['sheet', 'Sheet pan / no steel'], ['pizzaoven', 'Pizza oven']], state.surface, function (v) {
      var was = state.surface;
      state.surface = v;
      if (v === 'pizzaoven') state.tempF = state.style === 'neapolitan' ? 850 : 650;
      else if (was === 'pizzaoven') state.tempF = 550;
      ctl.temp.value = state.tempF;
      update();
    }));
    ctl.temp = field(gOven, 'Temperature (F)', number(state.tempF, 350, 1000, 25, function (v) { state.tempF = v; update(); }));
    ctl.bakeAt = el('input');
    ctl.bakeAt.type = 'datetime-local';
    ctl.bakeAt.addEventListener('input', function () { state.bakeAt = ctl.bakeAt.value; update(); });
    field(gOven, 'Bake at (optional)', ctl.bakeAt);

    function applyStyle(id) {
      var s = STYLES[id];
      state.style = id; state.shape = s.shape; state.tf = s.tf;
      if (s.size) state.size = s.size;
      if (s.pan) state.pan = s.pan.slice();
      state.hydration = s.hydration; state.salt = s.salt; state.oil = s.oil; state.sugar = s.sugar;
      if (state.surface === 'pizzaoven') state.tempF = id === 'neapolitan' ? 850 : 650;
      blendMessage = '';
      ['hydration', 'salt', 'oil', 'sugar', 'tf', 'size'].forEach(function (k) { ctl[k].value = state[k]; });
      ctl.shape.value = state.shape; ctl.panW.value = state.pan[0]; ctl.panL.value = state.pan[1];
      ctl.temp.value = state.tempF;
      sync();
    }

    function show(control, visible) { control.parentNode.hidden = !visible; }

    function sync() {
      show(ctl.size, state.shape === 'round');
      show(ctl.panW, state.shape === 'pan');
      show(ctl.panL, state.shape === 'pan');
      show(ctl.roomTemp, state.method === 'room');
      show(ctl.prefShare, state.preferment !== 'none');
      show(ctl.yeast, state.preferment !== 'sourdough');
      update();
    }

    function draw() {
      var c = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
      c.clearRect(0, 0, W, H);
      var longSide = state.shape === 'pan' ? Math.max(state.pan[0], state.pan[1]) : state.size;
      var shortSide = state.shape === 'pan' ? Math.min(state.pan[0], state.pan[1]) : state.size;
      var pxPerIn = Math.min(7, (W - 10) / longSide, (H - 8) / shortSide);
      var crust = '#d09040', sauce = '#c02000', cheese = '#ffd860';
      function px(v) { return Math.round(v); }
      if (state.shape === 'pan') {
        var w = longSide * pxPerIn, h = shortSide * pxPerIn;
        var x = px((W - w) / 2), y = px((H - h) / 2);
        c.fillStyle = '#000'; c.fillRect(x - 1, y - 1, px(w) + 2, px(h) + 2);
        c.fillStyle = crust; c.fillRect(x, y, px(w), px(h));
        c.fillStyle = cheese; c.fillRect(x + 4, y + 4, px(w) - 8, px(h) - 8);
        c.fillStyle = sauce;
        for (var sx = x + 12; sx < x + w - 14; sx += 22) c.fillRect(sx, y + 8, 6, px(h) - 16);
      } else {
        var r = Math.min(H / 2 - 4, state.size * pxPerIn / 2);
        var cx = W / 2, cy = H / 2;
        // Draw in 2px blocks so the circle looks hand-pixelled.
        for (var yy = -r; yy <= r; yy += 2) {
          for (var xx = -r; xx <= r; xx += 2) {
            var d = Math.sqrt(xx * xx + yy * yy);
            if (d > r) continue;
            c.fillStyle = d > r - 2 ? '#000' : d > r - 8 ? crust : d > r - 11 ? sauce : cheese;
            c.fillRect(px(cx + xx), px(cy + yy), 2, 2);
          }
        }
        c.fillStyle = sauce;
        [[-0.4, -0.3], [0.3, -0.4], [0.05, 0.05], [-0.35, 0.35], [0.4, 0.3]].forEach(function (p) {
          if (r > 22) c.fillRect(px(cx + p[0] * r) - 3, px(cy + p[1] * r) - 3, 6, 6);
        });
      }
    }

    var lastReport = '';
    function update() {
      var result = compute(state);
      lastReport = report(state, result);
      outEl.textContent = lastReport;
      var s = STYLES[state.style];
      flourInfo.textContent = 'Blend: ' + result.protein.toFixed(1) + '% protein. ' + s.name + ' target: ' + s.protein[1] + '% (' + s.protein[0] + ' to ' + s.protein[2] + '%).' + (blendMessage ? ' ' + blendMessage : '');
      blendBtn.disabled = state.flours.length < 2;
      draw();
    }

    function printRecipe() {
      var w = window.open('', '_blank');
      if (!w) { api.dialog({ title: 'PizzaCalc', lines: ['The printout was blocked by the browser. Select the recipe text and copy it instead.'] }); return; }
      w.document.title = 'PizzaCalc recipe';
      var pre = w.document.createElement('pre');
      pre.style.font = '12pt/1.35 "Courier New", monospace';
      pre.textContent = lastReport;
      w.document.body.appendChild(pre);
      w.focus();
      w.print();
    }

    var win = api.createWindow({
      container: api.desktop, title: 'PizzaCalc 1.0 (Unregistered)', icon: ICON,
      width: Math.min(820, api.view.width - 30), height: Math.min(640, api.view.height - 30),
      minWidth: 420, minHeight: 300, content: wrapEl,
      menus: [
        { label: 'File', items: [
          { label: 'Print Recipe...', action: printRecipe },
          { label: 'Reset', action: function () { state.flours = [flourRow('all-trumps', 100)]; drawFlours(); ctl.style.value = 'ny'; applyStyle('ny'); } },
          '-',
          { label: 'Exit', action: function () { win.close(); } }
        ] },
        { label: 'Help', items: [
          { label: 'About Flour...', action: function () {
            api.dialog({ title: 'About Flour', width: 440, lines: [
              'Flour bags list protein, not gluten. Gluten forms from part of that protein when the flour is wetted and worked, so protein is the practical stand-in for strength: more protein gives a chewier crust that stretches thinner without tearing.',
              'Each style has a protein range it works best in. Blend to target mixes your weakest and strongest flour to land on the middle of that range.',
              'Figures marked ~ are approximate: the middle of a published range, or a number that sources disagree on. Protein varies by lot, and Italian flours are better described by their W rating, so trust the bag or spec sheet in your kitchen and use "Other" to enter its number.',
              'Whole wheat, rye and spelt have plenty of protein but form weaker gluten than white flour, and vital wheat gluten is nearly all protein. Blend those by taste, not by the target.'] });
          } },
          { label: 'About PizzaCalc...', action: function () {
            api.dialog({ title: 'About PizzaCalc', icon: ICON, width: 400, lines: [
              'PizzaCalc 1.0, unregistered evaluation copy.',
              'If you use this program for more than 30 pizzas, please register by mailing a slice to Jordan Lapid, San Diego, CA.',
              'Dough weights are exact baker\'s maths. Yeast amounts and bake times are starting points.'] });
          } }
        ] }
      ],
      onClose: api.onClose
    });

    state.flours = [flourRow('all-trumps', 100)];
    drawFlours();
    sync();
    return win;
  }

  root.PizzaCalc = {
    STYLES: STYLES, FLOURS: FLOURS, compute: compute, report: report,
    blendToTarget: blendToTarget, blendProtein: blendProtein, yeastPercent: yeastPercent,
    bakeAdvice: bakeAdvice, icon: ICON, open: open
  };
})(typeof window !== 'undefined' ? window : globalThis);
