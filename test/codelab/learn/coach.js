/* [2026-12-26] The applications' steps, coached by Error Guy. No numbers to copy: a step says what
   to make, anything in a sensible range passes, and a miss gets a hint about what is off.
   A check gets r (what one frame drew: r.calls, r.bg, r.w) and c (the code without comments),
   and gives back true, or what Error Guy should say. */
(function () {
'use strict';
var apps = window.COURSE.apps;

// ---- what was drawn ----
function drew(r, names) { return r.calls.filter(function (x) { return names.indexOf(x.fn) >= 0; }); }
var ROUND = ['circle', 'ellipse'], BOXY = ['rect', 'square', 'quad'];
function round(r) { return drew(r, ROUND).map(function (s) { return { x: s.a[0], y: s.a[1], d: s.a[2], fill: s.fill, stroke: s.stroke, weight: s.weight, i: s.i }; }); }
function boxes(r) { return drew(r, BOXY).filter(function (s) { return s.fn !== 'quad'; }).map(function (s) { return { x: s.a[0], y: s.a[1], w: s.a[2], h: s.fn === 'square' || s.a[3] === undefined ? s.a[2] : s.a[3], fill: s.fill, stroke: s.stroke, i: s.i }; }); }
function texts(r) { return drew(r, ['text']).map(function (s) { return { s: String(s.a[0]), x: s.a[1], y: s.a[2] }; }); }
function emojis(r) { return Array.from(texts(r).map(function (t) { return t.s; }).join('')).filter(function (ch) { return ch.codePointAt(0) > 0x2000; }).length; }
function n(c, re) { return (c.match(re) || []).length; }
function declared(c, kind) { return (c.match(new RegExp('\\b' + kind + '\\s+[^;\\n]+', 'g')) || []).reduce(function (t, d) { return t + d.split(',').length; }, 0); }
// the snowman, from the ground up: the three lowest round things
function snow(r) { return round(r).sort(function (a, b) { return b.y - a.y; }); }

// ---- saying what is off ----
function much(off) { return off > 80 ? 'way' : 'a little'; }
function sideways(x, lo, hi, what) {
    if (x < lo) return 'Hmm... ' + what + ' looks ' + much(lo - x) + ' far to the left. Try sliding it more towards the center!';
    if (x > hi) return 'Hmm... ' + what + ' looks ' + much(x - hi) + ' far to the right. Try sliding it more towards the center!';
    return true;
}
function upDown(y, lo, hi, what) {
    if (y < lo) return 'Hmm... ' + what + ' is ' + much(lo - y) + ' too high. Try moving it down!';
    if (y > hi) return 'Hmm... ' + what + ' is ' + much(y - hi) + ' too low. Try moving it up!';
    return true;
}
function size(d, lo, hi, what) {
    if (d < lo) return what.charAt(0).toUpperCase() + what.slice(1) + ' is kind of tiny. Make it bigger!';
    if (d > hi) return 'Whoa, ' + what + ' is huge! Shrink it a bit.';
    return true;
}
function first() { for (var i = 0; i < arguments.length; i++) if (arguments[i] !== true) return arguments[i]; return true; }
// each rule is [a pattern, or a test of (r, c), and what to say when it fails]
function rules() {
    var list = [].slice.call(arguments);
    return function (r, c) {
        for (var i = 0; i < list.length; i++) if (!(list[i][0] instanceof RegExp ? list[i][0].test(c) : list[i][0](r, c))) return list[i][1];
        return true;
    };
}
function step(name, task, ok) { return { name: name, text: task, ok: ok }; }
var CLICK = /\b(mousePressed|mouseClicked)\b\s*(\(|=)/;

// a ball sitting on another: smaller, lined up, touching
function stacked(low, top, what, under) {
    return first(
        top.d < low.d * 0.95 ? true : 'Snowmen get smaller as they go up. Make ' + what + ' smaller than ' + under + '!',
        size(top.d, 30, 400, what),
        Math.abs(top.x - low.x) <= 30 ? true : 'Hmm... ' + what + ' looks ' + much(Math.abs(top.x - low.x)) + ' far to the ' + (top.x < low.x ? 'left' : 'right') + '. Try sliding it over ' + under + '!',
        top.y < low.y ? true : what.charAt(0).toUpperCase() + what.slice(1) + ' should sit ON TOP of ' + under + '. Move it up!',
        low.y - top.y > (low.d + top.d) / 2 * 1.15 ? what.charAt(0).toUpperCase() + what.slice(1) + ' is floating! Bring it down until they touch.' : true,
        low.y - top.y < (low.d + top.d) / 2 * 0.45 ? 'They\u2019re squished together. Move ' + what + ' up a bit!' : true
    );
}
function bottomBall(r) {
    var b = snow(r)[0];
    if (!b) return 'I don\u2019t see a circle yet. circle() is the one you want!';
    return first(size(b.d, 100, 210, 'your bottom circle'), sideways(b.x, 140, 260, 'it'), upDown(b.y, 260, 350, 'it'));
}
function middleBall(r) {
    var s = snow(r);
    if (s.length < 2) return 'I only see one circle. Add another one above it!';
    return stacked(s[0], s[1], 'the middle', 'the bottom');
}
function headBall(r) {
    var s = snow(r);
    if (s.length < 3) return 'He still needs a head! One more circle.';
    return stacked(s[1], s[2], 'the head', 'the middle');
}
function theFloor(r) { return boxes(r).sort(function (a, b) { return b.w - a.w; })[0]; }
function theSun(r) { return round(r).filter(function (s) { return s.y < 160 && (s.x < 140 || s.x > 260); })[0]; }

apps.snowman = { pic: 1, base: 'function setup() {\n  createCanvas(400, 400);\n}\n\nfunction draw() {\n  background(220);\n\n  // your snowman\n}\n' };
apps.snowman.solution = apps.snowman.base.replace('  // your snowman', '  // your snowman\n  circle(200, 300, 150);\n  circle(200, 190, 100);\n  circle(200, 110, 70);');
apps.floor = { pic: 1, from: 'snowman' };
apps.floor.solution = apps.snowman.solution.replace('  // your snowman', '  // your snowman\n  rect(0, 360, 400, 40);\n  ellipse(340, 60, 70, 70);');

var STEPS = {
snowman: [
    step('The bottom', 'Make the bottom circle!', bottomBall),
    step('The middle', 'Now stack a middle on top of it!', middleBall),
    step('The head', 'He needs a head!', headBall)
],
floor: [
    step('The floor', 'Give him some ground to stand on! A floor across the bottom.', function (r) {
        var f = theFloor(r), ball = round(r)[0];
        if (!f) return 'I don\u2019t see a floor yet. rect() would make a good one!';
        return first(
            f.w < 340 ? 'Your floor is too narrow. Stretch it all the way across!' : true,
            f.x > 30 ? 'There\u2019s a gap on the left side. Start the floor at the edge!' : true,
            f.x + f.w < 370 ? 'There\u2019s a gap on the right side. Make it a bit wider!' : true,
            upDown(f.y, 290, 390, 'the floor'),
            f.y + f.h < 385 ? 'I can see under your floor! Make it reach the bottom.' : true,
            !ball || f.i < ball.i ? true : 'Uh oh, your floor is covering him! Draw the floor BEFORE the circles in your code.'
        );
    }),
    step('The sun', 'It\u2019s a nice day. Put a sun in a top corner!', function (r) {
        if (theSun(r)) return first(size(theSun(r).d, 30, 140, 'your sun'));
        var high = round(r).filter(function (s) { return s.y < 160 && s.d < 150; })[0];
        if (round(r).length < 4) return 'No sun yet! Draw a round one up high.';
        return high ? 'Your sun is near the middle. Slide it into a corner!' : 'Your sun is down low. Move it up into the sky!';
    })
],
paint: [
    step('The sky', 'Color the sky!', function (r) {
        var b = r.bg;
        if (!b || (b[0] === b[1] && b[1] === b[2])) return 'The sky is still grey. Give background() some color!';
        return b[2] > b[0] + 20 ? true : 'Ooh, pretty, but that doesn\u2019t look like sky yet. Try more blue!';
    }),
    step('Snow', 'Make the floor white like snow.', function (r) {
        var f = theFloor(r);
        if (!f || !f.fill) return 'I can\u2019t find your floor\u2019s color. Put a fill() just above it!';
        return f.fill[0] > 200 && f.fill[1] > 200 && f.fill[2] > 200 ? true : 'That floor doesn\u2019t look snowy yet. Make it lighter! (A fill() goes right above the floor.)';
    }),
    step('The sun', 'Make the sun yellow, with no outline.', function (r) {
        var s = theSun(r);
        if (!s) return 'Where did the sun go? Put it back in a top corner!';
        if (!s.fill || !(s.fill[0] > 180 && s.fill[1] > 130 && s.fill[2] < 140)) return 'The sun isn\u2019t yellow yet. Put a fill() just above it: lots of red and green, not much blue!';
        return !s.stroke ? true : 'I can still see a line around the sun. noStroke() will fix that!';
    }),
    step('The snowman', 'Give your snowman a fill and a thicker outline.', function (r) {
        var s = snow(r).slice(0, 3);
        if (s.length < 3) return 'Part of your snowman is missing!';
        if (s.some(function (x) { return !x.fill || x.fill[0] < 170 || x.fill[2] < 170; })) return 'He\u2019s not very snowy. Give him a light fill() above his circles!';
        if (s.some(function (x) { return !x.stroke; })) return 'His outline is off! Turn it back on with stroke() above his circles.';
        return s.every(function (x) { return x.weight > 1; }) ? true : 'His outline is still thin. strokeWeight() makes it chunky!';
    })
],
emojis: [
    step('Big and centered', 'Make your text big and centered.', rules([/textAlign\s*\(\s*CENTER/, 'Your text isn\u2019t centered yet. textAlign() can do that!'], [/textSize\s*\(\s*([4-9]\d|\d{3})|textSize\s*\(\s*[a-zA-Z_]/, 'Make it BIG! Give textSize() a bigger number.'])),
    step('The first one', 'Draw a favorite emoji in the middle.', function (r) {
        var t = texts(r).filter(function (x) { return Array.from(x.s).some(function (ch) { return ch.codePointAt(0) > 0x2000; }); })[0];
        if (!t) return 'No emoji yet! Put one inside quotes in text().';
        return first(sideways(t.x, 120, 280, 'your emoji'), upDown(t.y, 130, 290, 'your emoji'));
    }),
    step('Two more', 'Two more favorites!', function (r) { return emojis(r) >= 3 ? true : emojis(r) === 2 ? 'Just one more!' : 'Two more emojis to go.'; }),
    step('A title', 'Add a smaller title at the top.', function (r, c) {
        var t = texts(r).filter(function (x) { return /[a-z]{2}/i.test(x.s); })[0];
        if (!t) return 'I don\u2019t see a title yet. Write some words with text()!';
        if (n(c, /textSize\s*\(/g) < 2) return 'Your title is as huge as your emojis. Set a smaller textSize() before it!';
        return first(upDown(t.y, 0, 110, 'your title'), sideways(t.x, 100, 300, 'your title'));
    })
],
bridge: [
    step('Fixed numbers', 'Save the road\u2019s height and the bridge side\u2019s width as consts.', function (r, c) { var k = declared(c, 'const'); return k >= 2 ? true : k ? 'One const down! One more for the other number.' : 'No consts yet. const is for numbers that never change!'; }),
    step('Changing numbers', 'The car and the middle piece will move. Make lets for them.', function (r, c) { var k = declared(c, 'let'); return k >= 2 ? true : k ? 'That\u2019s one. The other moving thing needs a let too!' : 'No lets yet. let is for numbers that change!'; }),
    step('The bridge', 'Draw both sides and the middle piece with your variables.', function (r) {
        var b = boxes(r);
        if (b.length < 3) return b.length ? 'I see ' + b.length + ' of 3 pieces. Keep building!' : 'No bridge yet! Three rectangles will do it.';
        if (!b.some(function (x) { return x.x <= 20; })) return 'Nothing is touching the left edge. Where\u2019s the left side?';
        return b.some(function (x) { return x.x + x.w >= 380; }) ? true : 'Nothing is touching the right edge. Where\u2019s the right side?';
    }),
    step('The car', 'Put a car on the road!', function (r) {
        if (boxes(r).length < 4) return 'I don\u2019t see the car\u2019s body yet.';
        return round(r).length ? true : 'Cars need wheels! Add something round.';
    })
],
smiley: [
    step('A size', 'Make a size value from the canvas\u2019s width and height.', rules([/\b(const|let|var)\s+\w+\s*=[^;\n]*\b(width|height)\b/, 'Make a variable out of width and height. min(width, height) is handy!'])),
    step('The face', 'Draw a face in the middle, using your size.', function (r, c) {
        var f = round(r).sort(function (a, b) { return b.d - a.d; })[0];
        if (!f) return 'No face yet! A big circle will do.';
        if (!/width\s*\/\s*2|width\s*\*\s*0?\.5/.test(c)) return 'Don\u2019t use a plain number for the middle. Half of width works on any canvas!';
        return sideways(f.x, r.w / 2 - 20, r.w / 2 + 20, 'your face');
    }),
    step('Eyes and a mouth', 'Eyes and a mouth! Then try another canvas size.', function (r) { return r.calls.length >= 4 ? true : r.calls.length === 3 ? 'Two eyes in. Now he needs a mouth!' : 'Give him two eyes and a mouth.'; })
],
bridgemoves: [
    step('Going up', 'Make the middle bridge piece float up!', rules([/-=|--|=\s*\w+\s*-\s*\d/, 'It isn\u2019t moving up yet. Take a little away from its y every frame!'])),
    step('Back to the bottom', 'When it leaves the top, send it back to the bottom.', rules([/if\s*\(/, 'You need an if: WHEN it\u2019s off the top...'], [/if\s*\([^\n]*<[^\n]*\)/, 'Check when its y gets SMALLER than the top of the screen.']))
],
bridgeslides: [
    step('Wait at the edge', 'Drive the car, but make it wait at the edge while the bridge is missing.', rules([/\+=|\+\+/, 'The car is parked! Add a little to its x every frame.'], [/if\s*\(/, 'Careful, it\u2019ll drive off the edge! Only move it IF it\u2019s safe.'])),
    step('Slide into place', 'When the car gets close, slide the bridge up into place.', function (r, c) { return !/-=|--/.test(c) ? 'The bridge still isn\u2019t sliding up.' : n(c, /\bif\s*\(/g) >= 2 ? true : 'Use a second if, so it only slides when the car is close.'; })
],
artmaker: [
    step('Paint', 'Paint where the mouse is while it\u2019s held down.', rules([/mouseX/, 'Your brush doesn\u2019t know where the mouse is. Try mouseX and mouseY!'], [/mouseY/, 'You\u2019ve got mouseX. The brush needs mouseY too!'], [/mouseIsPressed|mouseDragged/, 'It paints even when you\u2019re not clicking! Check if the mouse is held down.'])),
    step('New colors', 'Every click, a new color!', rules([CLICK, 'Nothing happens on a click yet. mousePressed is the one that hears it!'])),
    step('Brush size', 'Let the scroll wheel change your brush size.', rules([/mouseWheel/, 'Your program can\u2019t hear the wheel yet. Look for mouseWheel!']))
],
eightball: [
    step('The ball', 'Draw the ball and its window.', function (r) { var k = drew(r, ['circle', 'ellipse', 'triangle']).length; return k >= 2 ? true : k ? 'There\u2019s the ball! Now its little window.' : 'No ball yet. Draw a big round one!'; }),
    step('A random number', 'Pick a random number on every click.', rules([CLICK, 'Nothing listens for a click yet.'], [/random\s*\(/, 'Where\u2019s the luck? Use random()!'])),
    step('Answers', 'A different answer for each number!', function (r, c) { return n(c, /(['"`])[^'"`\n]{2,}\1/g) < 3 ? 'A magic ball needs a few answers. Write at least three!' : texts(r).length ? true : 'The answers are hiding! Show one with text().'; })
],
checkers: [
    step('One row', 'Use a loop to make one row of eight squares, taking turns with two colors.', function (r, c) {
        var b = boxes(r);
        if (!/\bfor\s*\(/.test(c)) return 'Don\u2019t type eight squares by hand! A for loop can do it.';
        if (b.length < 8) return 'I count ' + b.length + ' squares. You need eight across!';
        if (new Set(b.slice(0, 8).map(function (s) { return String(s.fill); })).size < 2) return 'They\u2019re all the same color! Take turns.';
        return Math.max.apply(null, b.map(function (s) { return s.x + s.w; })) >= 350 ? true : 'Your row stops short. Make the squares wider or space them out!';
    }),
    step('The board', 'Now a loop around your loop: the whole board!', function (r, c) { var k = boxes(r).length; return n(c, /\bfor\s*\(/g) < 2 ? 'Put a second for loop around the first one.' : k >= 64 ? true : 'I count ' + k + ' squares. A full board has 64!'; })
],
thankful: [
    step('Five things', 'Make a list (an array) of five things you\u2019re thankful for.', function (r, c) { return /\[[^\[\]]*(,[^\[\]]*){4}\]/.test(c) ? true : /\[[^\]]*\]/.test(c) ? 'Nice list! It needs five things in it.' : 'No array yet. It starts with [ and ends with ].'; }),
    step('Write them all', 'Loop through it and write each one.', function (r, c) { return !/\bfor\b|forEach/.test(c) ? 'Let a loop do the writing!' : texts(r).length >= 5 ? (new Set(texts(r).slice(0, 5).map(function (t) { return t.x + ',' + t.y; })).size >= 5 ? true : 'They\u2019re all piled on top of each other! Move each one down a bit.') : 'I don\u2019t see all five on the screen yet.'; })
],
buttons: [
    step('Button and score', 'Draw a round button and a score.', function (r) { return !round(r).length ? 'No button yet! Make a round one.' : texts(r).length ? true : 'Show the score with text()!'; }),
    step('Click it', 'Clicking the button scores, and makes it jump somewhere else.', rules([CLICK, 'Clicking does nothing yet. Listen with mousePressed!'], [/dist\s*\(/, 'Right now a click anywhere could count. dist() tells you how far the click is from the middle!'], [/random\s*\(/, 'Make it jump! random() can pick a new spot.'])),
    step('A trap', 'Sneaky! Add a rectangle trap that resets the score.', function (r, c) { return !boxes(r).length ? 'Where\u2019s the trap? Draw a rectangle!' : n(c, /\bif\s*\(/g) < 2 ? 'Clicking the trap needs its own if.' : n(c, /[^=!<>+\-]=\s*0\b/g) >= 2 ? true : 'The trap should put the score back to zero!'; })
],
reaction: [
    step('Start', 'Space picks left or right and starts a timer. (Click the program first so it hears you.)', rules([/keyPressed/, 'Your program can\u2019t hear keys yet. keyPressed does that!'], [/key\s*===?\s*['"] ['"]|keyCode\s*===?\s*32/, 'Check that the key is the space bar.'], [/random\s*\(/, 'Left or right should be a surprise. random()!'], [/millis\s*\(/, 'Start the clock! millis() tells the time.'])),
    step('The arrow', 'Show which arrow to press!', rules([/triangle\s*\(|line\s*\(|\u2190|\u2192|\u2B05|\u27A1/, 'I don\u2019t see an arrow. Draw one, or write one with text()!'])),
    step('Stop', 'The arrow key stops the timer. Show the time!', rules([/RIGHT_ARROW|ArrowRight|39/, 'The arrow keys don\u2019t do anything yet.'], [function (r, c) { return n(c, /millis\s*\(/g) >= 2; }, 'Look at the clock again and take away the start time!']))
],
guess: [
    step('Type a number', 'Collect the number keys as the player types.', rules([/keyPressed|keyTyped/, 'Your program can\u2019t hear typing yet.'], [/\+=|\+\s*key\b|push|concat/, 'Each new key should stick onto what\u2019s already typed!'])),
    step('Show it', 'Show a hint, and what they typed.', function (r) { return texts(r).length >= 2 ? true : 'I want to see two things written: the hint and the typing.'; }),
    step('Answer', 'Enter says higher, lower or correct. Then make the secret random!', rules([/ENTER|keyCode\s*===?\s*13|['"]Enter['"]/, 'Pressing Enter doesn\u2019t do anything yet.'], [/higher/i, 'Tell them when to guess higher!'], [/lower/i, 'Tell them when to guess lower!'], [/random\s*\(/, 'The secret is too easy to guess. Make it random!']))
],
snowfunction: [
    step('A function', 'Write a function that draws a snowman wherever you tell it.', function (r, c) { return !/function\s+(?!setup\b|draw\b)\w+\s*\(\s*\w+\s*,\s*\w+|\b(const|let|var)\s+\w+\s*=\s*(function\s*)?\(\s*\w+\s*,\s*\w+/.test(c) ? 'Make your own function that takes an x and a y.' : round(r).length >= 3 ? true : 'Your function is ready... now call it, so he shows up!'; }),
    step('Three of them', 'Now make three of them!', function (r) {
        if (round(r).length < 9) return 'I count ' + Math.floor(round(r).length / 3) + '. You want three snowmen!';
        return new Set(round(r).map(function (s) { return Math.round(s.x / 20); })).size >= 3 ? true : 'They\u2019re standing inside each other! Give each one a different x.';
    })
],
calculator: [
    step('Add and subtract', 'Make add and subtract functions that give back the answer.', function (r, c) { var k = n(c, /\breturn\b/g); return k >= 2 ? true : k ? 'One gives an answer back. Now the other!' : 'Your functions need to return something.'; }),
    step('Multiply and divide', 'Now multiply and divide. Don\u2019t let anyone divide by zero!', function (r, c) { return n(c, /\breturn\b/g) < 4 ? 'Two more functions to go!' : /[=!]==?\s*0\b/.test(c) ? true : 'What if someone divides by zero? Check for it!'; }),
    step('Show them', 'Show all four answers.', function (r) { var k = texts(r).length; return k >= 4 ? true : 'I see ' + k + ' of 4 answers on the screen.'; })
],
snowobject: [
    step('One object', 'Put his position, size and speed inside one object.', rules([/\bx\s*:/, 'Start an object with { and give him an x inside.'], [/\by\s*:/, 'He has an x. He needs a y too!'], [/\b(speed|vx|dx)\w*\s*:/, 'Give him a speed inside the object.'])),
    step('Draw him', 'Draw him from the object.', function (r, c) { return !/\w+\.x\b/.test(c) ? 'Use the object\u2019s own x, like yourName.x!' : round(r).length >= 3 ? true : 'Draw all of him: three circles.'; }),
    step('Bounce', 'Make him slide, and bounce off the walls!', rules([/\.x\s*\+=|\.x\s*=\s*\w+\.x\s*\+/, 'He\u2019s frozen solid! Add his speed to his x.'], [/\*=\s*-\s*1|=\s*-\s*\w|abs\s*\(/, 'He\u2019ll slide away forever. Flip his speed at the walls!']))
],
cats: [
    step('A new cat', 'Every click, add a new cat to a list.', rules([CLICK, 'Nothing happens on a click yet.'], [/\.push\s*\(/, 'push() puts a new cat on the list!'])),
    step('Draw them all', 'Now draw every cat in the list!', rules([/\bfor\b|forEach/, 'Go through the list with a loop.'], [/(circle|ellipse|text|triangle|image)\s*\(/, 'Your cats are invisible! Draw something for each one.']))
],
flowers: [
    step('The class', 'Make a Flower class that can show itself.', rules([/class\s+Flower/, 'No Flower class yet. class Flower starts it!'], [/\bshow\s*\(\s*\)\s*\{/, 'Give your flower a show() so it can draw itself.'])),
    step('Plant', 'Click to plant a new flower.', rules([CLICK, 'Clicking doesn\u2019t plant anything yet.'], [/new\s+Flower/, 'Make a fresh one with new Flower!'])),
    step('Show them all', 'Show every flower in your garden!', rules([/\bfor\b|forEach/, 'Loop through your garden.'], [/\.show\s*\(/, 'Ask each flower to show() itself.']))
],
fish: [
    step('Position and velocity', 'Give each fish a position and a velocity.', rules([function (r, c) { return n(c, /createVector\s*\(/g) >= 2 || /\bvx\b|vel/i.test(c); }, 'Each fish needs to know where it is AND where it\u2019s heading.'], [/\[|push\s*\(/, 'One fish is lonely! Keep a list of them.'])),
    step('Steer', 'Make every fish swim toward the mouse!', rules([/mouseX/, 'They don\u2019t know where the mouse is!'], [/\.(sub|add|limit)\s*\(|atan2|\+=/, 'Now nudge each velocity toward the mouse.']))
],
landscape: [
    step('Hills', 'Use noise to give your ground some hills.', function (r, c) { return !/noise\s*\(/.test(c) ? 'Flat so far. noise() makes smooth hills!' : !/\bfor\b/.test(c) || r.calls.length < 20 ? 'Draw lots of skinny columns with a loop.' : true; }),
    step('Scroll', 'Scroll it sideways!', rules([/noise\s*\([^\n]*(\+|frameCount)/, 'Add something that grows inside noise(), and the hills will move.'], [/\+=|\+\+|frameCount/, 'The number you added never changes. Make it grow!']))
],
enemy: [
    step('Walk', 'Walk your player with the arrows. No going through walls! (The maze is ready: MAZE[y][x] is \'#\' for a wall.)', rules([/keyPressed|keyIsDown/, 'Your player can\u2019t hear the keys yet.'], [/LEFT_ARROW|ArrowLeft|37/, 'Teach him the arrow keys!'], [/MAZE\s*\[[^\]]+\]\s*\[/, 'He walks through walls like a ghost! Look in MAZE before moving.'])),
    step('Draw them', 'Draw your player and the enemy.', function (r) { var k = round(r).length; return k >= 2 ? true : k ? 'There\u2019s one. Where\u2019s the other?' : 'I don\u2019t see anybody! Draw two round ones.'; }),
    step('The chase', 'Make the enemy take a step toward you twice a second.', rules([/enemy/i, 'Name him enemy, so I can find him!'], [/millis|frameCount\s*%|setInterval/, 'He\u2019s either frozen or way too fast. Time his steps!'], [/\bwhile\b|\bfor\b/, 'To find a path, he has to search the maze with a loop.'], [/open|queue|path|nextStep/i, 'Keep a list of squares still to check (call it open or queue).']))
],
sight: [
    step('Can it see you?', 'Write canSee: can one spot see another?', rules([/canSee|lineOfSight|sight/i, 'Make a function called canSee!'])),
    step('Only then', 'Only let the enemy move when it can see you!', rules([/(if|&&)[^\n]*(canSee|lineOfSight|sight)\w*\s*\(/i, 'He still chases through walls. Ask canSee inside an if!']))
],
walk: [
    step('Turn and walk', 'Turn and walk with the arrows.', rules([/keyIsDown|keyPressed/, 'The arrows don\u2019t do anything yet.'], [/cos\s*\(/, 'Which way is forward? cos() of your angle gives the x part.'], [/sin\s*\(/, 'You\u2019ve got the x part. sin() gives the y part!'])),
    step('Rays', 'Cast a ray for every strip of the screen. Far walls: shorter and darker.', function (r, c) { return !/\bfor\b/.test(c) ? 'You need one ray per strip. Loop across the screen!' : boxes(r).length >= 40 ? true : 'Use thinner strips, and more of them.'; })
],
decorate: [
    step('Sky and floor', 'Add a sky and a floor.', function (r) { var k = boxes(r).filter(function (x) { return x.w >= r.w - 10; }).length; return k >= 2 ? true : k ? 'That\u2019s one. Sky AND floor!' : 'Two wide rectangles, drawn before the walls.'; }),
    step('A billboard', 'Add a billboard that always faces you.', rules([/atan2|billboard|sprite/i, 'You need the direction from you to the thing. atan2() finds it!']))
],
solar: [
    step('The sun', 'Put a sun in the middle.', rules([/WEBGL/, 'For 3D, createCanvas needs WEBGL.'], [/sphere\s*\(/, 'No sun yet. sphere() makes a ball!'])),
    step('A planet', 'Send a planet around it!', function (r, c) { return n(c, /sphere\s*\(/g) < 2 ? 'A second ball for the planet!' : !/translate\s*\(/.test(c) ? 'The planet is stuck inside the sun. Move it out with translate()!' : /rotate[XYZ]?\s*\(|cos\s*\(/.test(c) ? true : 'Now make it go around. rotateY() and frameCount!'; })
],
room: [
    step('The floor', 'Make a floor out of a flat box.', rules([/WEBGL/, 'For 3D, createCanvas needs WEBGL.'], [/box\s*\(/, 'No floor yet. box() is what you want: wide, long and very thin!'])),
    step('A table', 'Put a table in your room.', function (r, c) { var k = n(c, /box\s*\(/g); return k >= 3 ? true : k === 2 ? 'That\u2019s a tabletop! Tables need legs too.' : 'Build a table from boxes: a top and some legs.'; })
],
crates: [
    step('Touching', 'Write a check: are two boxes touching?', rules([/(touch|collid|hit|overlap)\w*/i, 'Make a function called touching!'], [/abs\s*\(|<[^\n]*&&/, 'Compare how far apart they are with how big they are.'])),
    step('Move', 'Move your player with the arrows.', rules([/keyIsDown|keyPressed/, 'The arrows don\u2019t do anything yet.'], [/ARROW|Arrow/, 'Use LEFT_ARROW and friends.'])),
    step('Push', 'Touching a crate pushes it!', rules([/if\s*\([^\n]*(touch|collid|hit|overlap)\w*/i, 'The crate doesn\u2019t budge. IF you\u2019re touching it, move it too!']))
]
};
Object.keys(STEPS).forEach(function (id) { apps[id].steps = STEPS[id]; });
})();
