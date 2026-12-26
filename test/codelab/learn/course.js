/* [2026-12-26] Learn p5.js: the course. Videos and articles are blank until someone makes them
   (lessons/ID.json from the recorder, articles/ID.txt). Applications have steps that are checked;
   challenges have a list you tick yourself.
   A check gets r (the shapes one frame drew: r.calls, r.bg, r.w) and c (the code without comments). */
window.COURSE = (function () {
'use strict';
function u(name, list) { return { name: name, items: list.map(function (x) { return { type: x[0], id: x[1], name: x[2] }; }) }; }
var V = 'video', R = 'article', A = 'apply', C = 'challenge';
var units = [
    u('Pre-lesson', [[V, 'intro', 'What is programming, and what is p5.js?']]),
    u('Unit 1: Drawing', [
        [V, 'circles', 'Drawing circles'], [A, 'snowman', 'Simple snowman'],
        [V, 'shapes', 'Ellipse, square and rect'], [A, 'floor', 'Floor and sun'],
        [V, 'color', 'background, fill, stroke, noStroke, strokeWeight'], [A, 'paint', 'Color your picture'],
        [V, 'more', 'Triangle, quad, line and arc'], [C, 'beautiful', 'Beautiful snowman']]),
    u('Unit 2: Variables and sizing', [
        [R, 'text', 'Text'], [A, 'emojis', 'My favorite emojis'],
        [V, 'variables', 'let, const and var'], [A, 'bridge', 'A car and a bridge'],
        [R, 'anysize', 'Working on any canvas size'], [A, 'smiley', 'Any-size smiley']]),
    u('Unit 3: Movement and decisions', [
        [V, 'drawloop', 'The draw loop'], [A, 'bridgemoves', 'The bridge side moves'],
        [V, 'ifs', 'if, else if, else'], [A, 'bridgeslides', 'The bridge slides into place'],
        [C, 'animated', 'Animated snowman'],
        [V, 'mouse', 'The mouse'], [A, 'artmaker', 'Art maker'],
        [R, 'random', 'Random numbers'], [A, 'eightball', 'Magic 8 ball'],
        [C, 'clicker', 'Clicker game']]),
    u('Unit 4: Loops and input', [
        [V, 'loops', 'Loops'], [A, 'checkers', 'Checkerboard'],
        [R, 'arrays', 'Arrays'], [A, 'thankful', 'Five things I\u2019m thankful for'],
        [V, 'collision', 'Collision'], [A, 'buttons', 'Button chaos'],
        [R, 'keys', 'Key input'], [A, 'reaction', 'Reaction time test'], [A, 'guess', 'Guess the number']]),
    u('Unit 5: Organizing code', [
        [V, 'drawfunctions', 'Functions that draw'], [A, 'snowfunction', 'A snowman function'],
        [V, 'returns', 'Functions that return'], [A, 'calculator', 'Calculator'],
        [V, 'objects', 'Objects'], [A, 'snowobject', 'The snowman becomes an object'], [A, 'cats', 'Spawn cats on click'],
        [V, 'classes', 'Classes'], [A, 'flowers', 'Flower classes'],
        [C, 'platformer', 'Super project: a huge platformer']]),
    u('Unit 6: Advanced 2D', [
        [R, 'vectors', 'Vectors'], [A, 'fish', 'Fish that follow the mouse'],
        [R, 'perlin', 'Perlin noise'], [A, 'landscape', 'Scrolling landscape'],
        [R, 'astar', 'Pathfinding with A*'], [A, 'enemy', 'An enemy that finds you'],
        [R, 'dda', 'Raycasting 1: 2D DDA'], [A, 'sight', 'It only chases when it sees you'],
        [R, 'pseudo3d', 'Raycasting 2: a pseudo 3D scene'], [A, 'walk', 'Walk around your maze'],
        [R, 'billboards', 'Raycasting 3: walls and billboards'], [A, 'decorate', 'Decorate the maze'],
        [C, 'horror', 'Maze horror game']]),
    u('Unit 7: 3D', [
        [R, 'intro3d', 'Intro to 3D'], [A, 'solar', 'Spinning solar system'],
        [R, 'shapes3d', 'Making 3D shapes'], [A, 'room', 'Build a room'],
        [R, 'collision3d', '3D collisions'], [A, 'crates', 'Push crates around'],
        [C, 'platformer3d', '3D platformer']]),
    u('Final challenge', [[C, 'final', 'Your own game']])
];

// ---- checks ----
function n(c, re) { return (c.match(re) || []).length; }
function drew(r, names) { return r.calls.filter(function (x) { return names.indexOf(x.fn) >= 0; }); }
function words(r) { return drew(r, ['text']).map(function (x) { return String(x.a[0]); }); }
function emojis(r) { return Array.from(words(r).join('')).filter(function (ch) { return ch.codePointAt(0) > 0x2000; }).length; }
var ROUND = ['circle', 'ellipse'], BOXY = ['rect', 'square', 'quad'];
function declared(c, kind) { return (c.match(new RegExp('\\b' + kind + '\\s+[^;\\n]+', 'g')) || []).reduce(function (t, d) { return t + d.split(',').length; }, 0); }
var CLICK = /\b(mousePressed|mouseClicked)\b\s*(\(|=)/;
function step(name, text, ok, hint) { return { name: name, text: text, ok: ok, code: hint || '' }; }
function has(re) { return function (r, c) { return re.test(c); }; }
function all() { var res = [].slice.call(arguments); return function (r, c) { return res.every(function (re) { return re.test(c); }); }; }

function sketch(top, setup, draw, more) {
    return (top ? top + '\n\n' : '') + 'function setup() {\n  createCanvas(400, 400);\n' + (setup ? setup + '\n' : '') + '}\n\nfunction draw() {\n' + draw + '\n}\n' + (more ? '\n' + more + '\n' : '');
}
var EMPTY = sketch('', '', '  background(220);');

// ---- the maze the Unit 6 applications start with ----
var MAZE = [
    "const MAZE = [",
    "  '##########',",
    "  '#...#....#',",
    "  '#.#.#.##.#',",
    "  '#.#...#..#',",
    "  '#.####..##',",
    "  '#......#.#',",
    "  '#.##.#...#',",
    "  '#..#.###.#',",
    "  '##.......#',",
    "  '##########'",
    "];",
    "const CELL = 40;"].join('\n');
var DRAWMAZE = [
    "function drawMaze() {",
    "  background(240);",
    "  noStroke();",
    "  fill(60);",
    "  for (let y = 0; y < 10; y++) {",
    "    for (let x = 0; x < 10; x++) {",
    "      if (MAZE[y][x] === '#') square(x * CELL, y * CELL, CELL);",
    "    }",
    "  }",
    "}"].join('\n');

// each app: from (carry on from that code), base (starter), solution (for the picture), steps
var apps = {
    paint: { from: 'floor', pic: 1, solution: sketch('', '', "  background(135, 206, 235);\n  // your snowman\n  noStroke();\n  fill(255);\n  rect(0, 360, 400, 40);\n  fill(255, 215, 0);\n  ellipse(340, 60, 70, 70);\n  fill(255);\n  stroke(40);\n  strokeWeight(4);\n  circle(200, 300, 150);\n  circle(200, 190, 100);\n  circle(200, 110, 70);"), steps: [
        step('The sky', 'Color the sky: change the background to a sky blue.', function (r) { var b = r.bg; return b && b[2] > b[0] + 40; }, 'background(135, 206, 235);'),
        step('Snow', 'Make the floor white like snow: put a fill just above the rect.', function (r) { var f = drew(r, BOXY)[0]; return f && f.fill && f.fill[0] > 200 && f.fill[1] > 200 && f.fill[2] > 200; }, 'fill(255);'),
        step('The sun', 'Make the sun yellow with no outline: noStroke() and a yellow fill above its ellipse.', function (r) { return drew(r, ['ellipse']).some(function (s) { return !s.stroke && s.fill && s.fill[0] > 200 && s.fill[1] > 150 && s.fill[2] < 130; }); }, 'noStroke();\nfill(255, 215, 0);'),
        step('The snowman', 'Give the snowman a fill and a thicker outline: fill, stroke and strokeWeight above his circles.', function (r) { var s = drew(r, ['circle']); return s.length >= 3 && s.every(function (x) { return x.fill && x.stroke && x.weight > 1; }); }, 'fill(255);\nstroke(40);\nstrokeWeight(4);')
    ] },
    emojis: { pic: 1, base: EMPTY, solution: sketch('', '  textAlign(CENTER, CENTER);', "  background(255, 240, 200);\n  textSize(90);\n  text('\uD83D\uDE00', 200, 210);\n  text('\uD83C\uDF55', 90, 300);\n  text('\uD83D\uDE80', 310, 300);\n  textSize(30);\n  text('My favorite emojis', 200, 50);"), steps: [
        step('Big and centered', 'Make the text big and centered.', all(/textAlign\s*\(\s*CENTER/, /textSize\s*\(/), 'textAlign(CENTER, CENTER);\ntextSize(90);'),
        step('The first one', 'Draw one favorite emoji in the middle.', function (r) { return emojis(r) >= 1; }, "text('\uD83D\uDE00', 200, 200);"),
        step('Two more', 'Add two more.', function (r) { return emojis(r) >= 3; }),
        step('A title', 'Write a smaller title at the top.', function (r, c) { return n(c, /textSize\s*\(/g) >= 2 && drew(r, ['text']).some(function (x) { return /[a-z]/i.test(String(x.a[0])) && x.a[2] < 110; }); }, "textSize(30);\ntext('My favorite emojis', 200, 50);")
    ] },
    bridge: { pic: 1, base: EMPTY, solution: sketch("const roadY = 250;\nconst sideW = 150;\nlet carX = 20;\nlet bridgeY = 340;", '', "  background(170, 215, 255);\n  noStroke();\n  fill(90);\n  rect(0, roadY, sideW, 150);\n  rect(400 - sideW, roadY, sideW, 150);\n  fill(150, 100, 60);\n  rect(sideW, bridgeY, 400 - sideW * 2, 20);\n  fill(220, 60, 60);\n  rect(carX, roadY - 30, 60, 20);\n  fill(30);\n  circle(carX + 12, roadY - 8, 16);\n  circle(carX + 48, roadY - 8, 16);"), steps: [
        step('Fixed numbers', 'Make consts for the road height and the width of each bridge side.', function (r, c) { return declared(c, 'const') >= 2; }, 'const roadY = 250;\nconst sideW = 150;'),
        step('Changing numbers', 'Make lets for the car position and the middle bridge piece.', function (r, c) { return declared(c, 'let') >= 2; }, 'let carX = 20;\nlet bridgeY = 340;'),
        step('The bridge', 'Draw both sides and the middle piece using those variables.', function (r) { return drew(r, BOXY).length >= 3; }, 'rect(0, roadY, sideW, 150);'),
        step('The car', 'Draw a car on the road.', function (r) { return drew(r, BOXY).length >= 4 && drew(r, ROUND).length >= 1; })
    ] },
    smiley: { pic: 1, base: EMPTY, solution: sketch('', '', "  const s = min(width, height);\n  background(220);\n  fill(255, 220, 0);\n  circle(width / 2, height / 2, s * 0.8);\n  fill(0);\n  circle(width / 2 - s * 0.14, height / 2 - s * 0.1, s * 0.08);\n  circle(width / 2 + s * 0.14, height / 2 - s * 0.1, s * 0.08);\n  noFill();\n  arc(width / 2, height / 2 + s * 0.08, s * 0.4, s * 0.3, 0, PI);"), steps: [
        step('A size', 'Make a size value from the canvas width and height.', has(/\b(const|let|var)\s+\w+\s*=[^;\n]*\b(width|height)\b/), 'const s = min(width, height);'),
        step('The face', 'Draw the face in the middle using that size.', function (r, c) { return /width\s*\/\s*2/.test(c) && drew(r, ROUND).some(function (x) { return Math.abs(x.a[0] - r.w / 2) < 10; }); }, 'circle(width / 2, height / 2, s * 0.8);'),
        step('Eyes and a mouth', 'Add eyes and a mouth. Then change createCanvas to another size and check it still looks right.', function (r) { return r.calls.length >= 4; })
    ] },
    bridgemoves: { from: 'bridge', base: null, steps: [
        step('Going up', 'Move the bridge piece up a little every frame.', has(/-=|--|=\s*\w+\s*-\s*\d/), 'bridgeY -= 2;'),
        step('Back to the bottom', 'When it leaves the top, send it back to the bottom.', has(/if\s*\([^\n]*<[^\n]*\)/), 'if (bridgeY < -20) {\n  bridgeY = 400;\n}')
    ] },
    bridgeslides: { from: 'bridgemoves', steps: [
        step('Wait at the edge', 'The car drives, but waits at the edge while the bridge is missing.', all(/if\s*\(/, /\+=|\+\+/), 'if (carX < 85 || bridgeY <= roadY) {\n  carX += 2;\n}'),
        step('Slide into place', 'When the car gets close, the bridge slides up into place.', function (r, c) { return n(c, /\bif\s*\(/g) >= 2 && /-=|--/.test(c); }, 'if (carX > 20 && bridgeY > roadY) {\n  bridgeY -= 4;\n}')
    ] },
    artmaker: { base: sketch('', '  background(255);', ''), solution: sketch("let brush = 20;\nlet shade = 0;", '  background(255);', "  noStroke();\n  fill(shade, 100, 200);\n  if (mouseIsPressed) {\n    circle(mouseX, mouseY, brush);\n  }", "function mousePressed() {\n  shade = random(255);\n}\n\nfunction mouseWheel(event) {\n  brush = constrain(brush - event.delta / 20, 4, 80);\n}"), steps: [
        step('Paint', 'Paint where the mouse is while it is held down.', all(/mouseIsPressed|mouseDragged/, /mouseX/, /mouseY/), 'if (mouseIsPressed) {\n  circle(mouseX, mouseY, 20);\n}'),
        step('New colors', 'Pick a new color on each click.', has(CLICK), 'function mousePressed() {\n  \n}'),
        step('Brush size', 'Change the brush size with the scroll wheel.', has(/mouseWheel/), 'function mouseWheel(event) {\n  // event.delta says which way\n}')
    ] },
    eightball: { base: EMPTY, solution: sketch("const answers = ['Yes', 'No', 'Maybe', 'Ask again'];\nlet pick = 0;", '  textAlign(CENTER, CENTER);', "  background(220);\n  fill(20);\n  circle(200, 200, 280);\n  fill(40, 60, 160);\n  circle(200, 200, 130);\n  fill(255);\n  textSize(20);\n  text(answers[pick], 200, 200);", "function mousePressed() {\n  pick = floor(random(answers.length));\n}"), steps: [
        step('The ball', 'Draw the ball and its window.', function (r) { return drew(r, ['circle', 'ellipse', 'triangle']).length >= 2; }),
        step('A random number', 'Pick a random number on each click.', all(CLICK, /random\s*\(/), 'pick = floor(random(4));'),
        step('Answers', 'Show a different answer for each number.', function (r, c) { return drew(r, ['text']).length >= 1 && n(c, /(['"`])[^'"`\n]{2,}\1/g) >= 3; }, "text(answers[pick], 200, 200);")
    ] },
    checkers: { pic: 1, base: EMPTY, solution: sketch('', '', "  background(220);\n  noStroke();\n  for (let row = 0; row < 8; row++) {\n    for (let col = 0; col < 8; col++) {\n      fill((row + col) % 2 === 0 ? 240 : 60);\n      square(col * 50, row * 50, 50);\n    }\n  }"), steps: [
        step('One row', 'Use a loop to draw one row of eight squares, alternating colors.', function (r, c) { return /\bfor\s*\(/.test(c) && drew(r, BOXY).length >= 8; }, 'for (let col = 0; col < 8; col++) {\n  \n}'),
        step('The board', 'Put a second loop around it to make the whole board.', function (r, c) { return n(c, /\bfor\s*\(/g) >= 2 && drew(r, BOXY).length >= 64; })
    ] },
    thankful: { pic: 1, base: EMPTY, solution: sketch("const things = ['family', 'friends', 'food', 'music', 'snow'];", '', "  background(255, 245, 230);\n  fill(40);\n  textSize(28);\n  for (let i = 0; i < things.length; i++) {\n    text(things[i], 60, 80 + i * 60);\n  }"), steps: [
        step('Five things', 'Make an array of five things.', has(/\[[^\[\]]*(,[^\[\]]*){4}\]/), "const things = ['', '', '', '', ''];"),
        step('Write them all', 'Loop through it and write each one on screen.', function (r, c) { return /\bfor\b|forEach/.test(c) && drew(r, ['text']).length >= 5; }, 'for (let i = 0; i < things.length; i++) {\n  \n}')
    ] },
    buttons: { base: EMPTY, solution: sketch("let x = 200;\nlet y = 200;\nlet score = 0;", '', "  background(220);\n  fill(230, 70, 70);\n  rect(20, 300, 90, 60);\n  fill(70, 150, 230);\n  circle(x, y, 60);\n  fill(0);\n  textSize(24);\n  text('Score: ' + score, 20, 40);", "function mousePressed() {\n  if (dist(mouseX, mouseY, x, y) < 30) {\n    score += 1;\n    x = random(30, 370);\n    y = random(70, 270);\n  }\n  if (mouseX > 20 && mouseX < 110 && mouseY > 300 && mouseY < 360) {\n    score = 0;\n  }\n}"), steps: [
        step('Button and score', 'Draw a round button and a score.', function (r) { return drew(r, ROUND).length >= 1 && drew(r, ['text']).length >= 1; }),
        step('Click it', 'A click inside the circle scores and moves the button.', all(CLICK, /dist\s*\(/, /random\s*\(/), 'if (dist(mouseX, mouseY, x, y) < 30) {\n  \n}'),
        step('A trap', 'Add a rectangle trap that resets the score.', function (r, c) { return drew(r, BOXY).length >= 1 && n(c, /\bif\s*\(/g) >= 2 && n(c, /[^=!<>+\-]=\s*0\b/g) >= 2; })
    ] },
    reaction: { base: EMPTY, solution: sketch("let way = '';\nlet start = 0;\nlet took = 0;", '  textAlign(CENTER, CENTER);', "  background(30);\n  fill(255);\n  textSize(90);\n  if (way === 'left') text('\u2190', 200, 200);\n  if (way === 'right') text('\u2192', 200, 200);\n  textSize(20);\n  text(way === '' ? 'Press space' : 'Press that arrow!', 200, 60);\n  if (took > 0) text(took + ' ms', 200, 320);", "function keyPressed() {\n  if (key === ' ') {\n    way = random(['left', 'right']);\n    start = millis();\n    took = 0;\n  }\n  if ((keyCode === RIGHT_ARROW && way === 'right') || (keyCode === LEFT_ARROW && way === 'left')) {\n    took = round(millis() - start);\n    way = '';\n  }\n}"), steps: [
        step('Start', 'Space picks left or right and starts a timer. (Click the program first so it hears your keys.)', all(/keyPressed/, /key\s*===?\s*['"] ['"]|keyCode\s*===?\s*32/, /random\s*\(/, /millis\s*\(/), "if (key === ' ') {\n  start = millis();\n}"),
        step('The arrow', 'Show the arrow to press.', has(/triangle\s*\(|line\s*\(|\u2190|\u2192|\u2B05|\u27A1/), "text('\u2192', 200, 200);"),
        step('Stop', 'The right arrow key stops the timer and shows the time.', function (r, c) { return /RIGHT_ARROW|ArrowRight|39/.test(c) && n(c, /millis\s*\(/g) >= 2; }, 'if (keyCode === RIGHT_ARROW) {\n  took = millis() - start;\n}')
    ] },
    guess: { base: EMPTY, solution: sketch("let secret;\nlet typed = '';\nlet hint = 'Guess 1 to 100';", '  secret = floor(random(1, 101));', "  background(240);\n  fill(0);\n  textSize(28);\n  text(hint, 60, 140);\n  text(typed, 60, 220);", "function keyPressed() {\n  if (key >= '0' && key <= '9') {\n    typed += key;\n  }\n  if (keyCode === ENTER) {\n    const g = Number(typed);\n    if (g < secret) hint = 'Higher!';\n    else if (g > secret) hint = 'Lower!';\n    else hint = 'Correct!';\n    typed = '';\n  }\n}"), steps: [
        step('Type a number', 'Collect the number keys as the player types.', all(/keyPressed|keyTyped/, /\+=|\+\s*key\b|push|concat/), "if (key >= '0' && key <= '9') {\n  typed += key;\n}"),
        step('Show it', 'Show a hint and what was typed.', function (r) { return drew(r, ['text']).length >= 2; }),
        step('Answer', 'Enter answers higher, lower or correct. Then make the secret random.', all(/ENTER|keyCode\s*===?\s*13|['"]Enter['"]/, /higher/i, /lower/i, /random\s*\(/), 'if (keyCode === ENTER) {\n  \n}')
    ] },
    snowfunction: { pic: 1, base: EMPTY, solution: sketch('', '', "  background(135, 206, 235);\n  snowman(80, 340);\n  snowman(200, 340);\n  snowman(320, 340);", "function snowman(x, y) {\n  fill(255);\n  circle(x, y, 90);\n  circle(x, y - 65, 60);\n  circle(x, y - 110, 40);\n}"), steps: [
        step('A function', 'Write a function that draws a snowman at any x and y.', function (r, c) { return /function\s+(?!setup\b|draw\b)\w+\s*\(\s*\w+\s*,\s*\w+|\b(const|let|var)\s+\w+\s*=\s*(function\s*)?\(\s*\w+\s*,\s*\w+/.test(c) && drew(r, ROUND).length >= 3; }, 'function snowman(x, y) {\n  \n}'),
        step('Three of them', 'Call it three times.', function (r) { return drew(r, ROUND).length >= 9; }, 'snowman(80, 340);')
    ] },
    calculator: { pic: 1, base: EMPTY, solution: sketch('', '', "  background(255);\n  fill(0);\n  textSize(24);\n  text('12 + 4 = ' + add(12, 4), 80, 100);\n  text('12 - 4 = ' + subtract(12, 4), 80, 160);\n  text('12 x 4 = ' + multiply(12, 4), 80, 220);\n  text('12 / 0 = ' + divide(12, 0), 80, 280);", "function add(a, b) {\n  return a + b;\n}\n\nfunction subtract(a, b) {\n  return a - b;\n}\n\nfunction multiply(a, b) {\n  return a * b;\n}\n\nfunction divide(a, b) {\n  if (b === 0) return 'no';\n  return a / b;\n}"), steps: [
        step('Add and subtract', 'Write add and subtract functions that return the answer.', function (r, c) { return n(c, /\breturn\b/g) >= 2; }, 'function add(a, b) {\n  return a + b;\n}'),
        step('Multiply and divide', 'Write multiply and divide, handling divide by zero.', function (r, c) { return n(c, /\breturn\b/g) >= 4 && /[=!]==?\s*0\b/.test(c); }),
        step('Show them', 'Show all four answers.', function (r) { return drew(r, ['text']).length >= 4; }, 'text(add(12, 4), 80, 100);')
    ] },
    snowobject: { from: 'snowfunction', base: null, solution: sketch("const man = { x: 200, y: 340, size: 90, speed: 2 };", '', "  background(135, 206, 235);\n  fill(255);\n  circle(man.x, man.y, man.size);\n  circle(man.x, man.y - man.size * 0.7, man.size * 0.65);\n  circle(man.x, man.y - man.size * 1.2, man.size * 0.45);\n  man.x += man.speed;\n  if (man.x > 355 || man.x < 45) {\n    man.speed *= -1;\n  }"), steps: [
        step('One object', 'Put his position, size and speed in one object.', all(/\bx\s*:/, /\b(speed|vx|dx)\w*\s*:/), 'const man = { x: 200, y: 340, size: 90, speed: 2 };'),
        step('Draw him', 'Draw him from the object.', function (r, c) { return /\w+\.x\b/.test(c) && drew(r, ROUND).length >= 3; }, 'circle(man.x, man.y, man.size);'),
        step('Bounce', 'Make him slide and bounce off the walls.', all(/\.x\s*\+=|\.x\s*=\s*\w+\.x\s*\+/, /\*=\s*-\s*1|=\s*-\s*\w|abs\s*\(/), 'man.x += man.speed;')
    ] },
    cats: { base: EMPTY, solution: sketch("const cats = [];", '', "  background(220);\n  for (const cat of cats) {\n    fill(cat.shade, 150, 80);\n    circle(cat.x, cat.y, 40);\n    triangle(cat.x - 18, cat.y - 8, cat.x - 14, cat.y - 30, cat.x - 2, cat.y - 18);\n    triangle(cat.x + 18, cat.y - 8, cat.x + 14, cat.y - 30, cat.x + 2, cat.y - 18);\n  }", "function mousePressed() {\n  cats.push({ x: mouseX, y: mouseY, shade: random(100, 255) });\n}"), steps: [
        step('A new cat', 'Each click adds a cat object to an array.', all(CLICK, /\.push\s*\(/), 'cats.push({ x: mouseX, y: mouseY });'),
        step('Draw them all', 'Loop through the array and draw every cat.', all(/\bfor\b|forEach/, /(circle|ellipse|text|triangle|image)\s*\(/), 'for (const cat of cats) {\n  \n}')
    ] },
    flowers: { base: EMPTY, solution: sketch("class Flower {\n  constructor(x, y) {\n    this.x = x;\n    this.y = y;\n  }\n  show() {\n    fill(255, 120, 170);\n    for (let a = 0; a < 6; a++) {\n      circle(this.x + cos(a * PI / 3) * 18, this.y + sin(a * PI / 3) * 18, 22);\n    }\n    fill(255, 210, 0);\n    circle(this.x, this.y, 22);\n  }\n}\n\nconst garden = [];", '', "  background(120, 190, 110);\n  for (const f of garden) {\n    f.show();\n  }", "function mousePressed() {\n  garden.push(new Flower(mouseX, mouseY));\n}"), steps: [
        step('The class', 'Write a Flower class that can show itself.', all(/class\s+Flower/, /\bshow\s*\(\s*\)\s*\{/), 'class Flower {\n  constructor(x, y) {\n  }\n  show() {\n  }\n}'),
        step('Plant', 'Plant a new flower on each click.', all(CLICK, /new\s+Flower/), 'garden.push(new Flower(mouseX, mouseY));'),
        step('Show them all', 'Show every flower.', all(/\.show\s*\(/, /\bfor\b|forEach/))
    ] },
    fish: { base: EMPTY, solution: sketch("const fish = [];", "  for (let i = 0; i < 12; i++) {\n    fish.push({ pos: createVector(random(400), random(400)), vel: createVector(1, 0) });\n  }", "  background(20, 80, 140);\n  fill(255, 160, 60);\n  noStroke();\n  const mouse = createVector(mouseX, mouseY);\n  for (const f of fish) {\n    const steer = p5.Vector.sub(mouse, f.pos).setMag(0.1);\n    f.vel.add(steer).limit(3);\n    f.pos.add(f.vel);\n    push();\n    translate(f.pos.x, f.pos.y);\n    rotate(f.vel.heading());\n    ellipse(0, 0, 26, 12);\n    triangle(-12, 0, -22, -7, -22, 7);\n    pop();\n  }"), steps: [
        step('Position and velocity', 'Give each fish a position and a velocity.', function (r, c) { return (n(c, /createVector\s*\(/g) >= 2 || /\bvx\b|vel/i.test(c)) && /\[|push\s*\(/.test(c); }, 'fish.push({ pos: createVector(200, 200), vel: createVector(1, 0) });'),
        step('Steer', 'Steer every fish toward the mouse.', all(/mouseX/, /\.(sub|add|limit)\s*\(|atan2|\+=/))
    ] },
    landscape: { pic: 1, base: EMPTY, solution: sketch("let off = 0;", '', "  background(180, 220, 255);\n  noStroke();\n  fill(70, 140, 70);\n  for (let x = 0; x < 400; x += 5) {\n    const h = noise((x + off) * 0.01) * 250;\n    rect(x, 400 - h, 5, h);\n  }\n  off += 2;"), steps: [
        step('Hills', 'Use noise for the height of each column of ground.', function (r, c) { return /noise\s*\(/.test(c) && /\bfor\b/.test(c) && r.calls.length >= 20; }, 'const h = noise(x * 0.01) * 250;'),
        step('Scroll', 'Scroll it sideways.', function (r, c) { return /noise\s*\([^\n]*(\+|frameCount)/.test(c) && /\+=|\+\+|frameCount/.test(c); }, 'off += 2;')
    ] },
    enemy: { base: MAZE + "\n\nfunction setup() {\n  createCanvas(400, 400);\n}\n\nfunction draw() {\n  drawMaze();\n}\n\n" + DRAWMAZE + '\n',
        solution: MAZE + "\nconst player = { x: 1, y: 1 };\nconst enemy = { x: 8, y: 8 };\n\nfunction setup() {\n  createCanvas(400, 400);\n}\n\nfunction draw() {\n  drawMaze();\n  fill(40, 110, 230);\n  circle(player.x * CELL + 20, player.y * CELL + 20, 28);\n  fill(220, 50, 50);\n  circle(enemy.x * CELL + 20, enemy.y * CELL + 20, 28);\n  if (frameCount % 30 === 0) {\n    const next = nextStep(enemy, player);\n    enemy.x = next.x;\n    enemy.y = next.y;\n  }\n}\n\nfunction keyPressed() {\n  let x = player.x;\n  let y = player.y;\n  if (keyCode === LEFT_ARROW) x--;\n  if (keyCode === RIGHT_ARROW) x++;\n  if (keyCode === UP_ARROW) y--;\n  if (keyCode === DOWN_ARROW) y++;\n  if (MAZE[y][x] !== '#') {\n    player.x = x;\n    player.y = y;\n  }\n}\n\n// A*: always look at the square that seems closest to the goal\nfunction nextStep(from, to) {\n  const h = (p) => abs(p.x - to.x) + abs(p.y - to.y);\n  const open = [{ x: from.x, y: from.y, g: 0, first: null }];\n  const seen = {};\n  while (open.length > 0) {\n    open.sort((a, b) => a.g + h(a) - (b.g + h(b)));\n    const p = open.shift();\n    if (h(p) === 0) return p.first || from;\n    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {\n      const q = { x: p.x + dx, y: p.y + dy, g: p.g + 1 };\n      if (MAZE[q.y][q.x] === '#' || seen[q.x + ',' + q.y]) continue;\n      seen[q.x + ',' + q.y] = true;\n      q.first = p.first || q;\n      open.push(q);\n    }\n  }\n  return from;\n}\n\n" + DRAWMAZE + '\n',
        steps: [
        step('Walk', 'Move the player with the arrows without passing walls. The maze is given: MAZE[y][x] is \'#\' for a wall.', all(/keyPressed|keyIsDown/, /LEFT_ARROW|ArrowLeft|37/, /MAZE\s*\[[^\]]+\]\s*\[/), "if (MAZE[y][x] !== '#') {\n  player.x = x;\n  player.y = y;\n}"),
        step('Draw them', 'Draw the player and the enemy.', function (r) { return drew(r, ['circle', 'ellipse']).length >= 2; }),
        step('The chase', 'The enemy takes the next step of the path twice a second.', all(/millis|frameCount\s*%|setInterval/, /enemy/i, /\bwhile\b|\bfor\b/, /open|queue|path|nextStep/i), 'if (frameCount % 30 === 0) {\n  \n}')
    ] },
    sight: { from: 'enemy', steps: [
        step('Can it see you?', 'Write a function canSee(a, b) that checks the line of sight with DDA.', has(/canSee|lineOfSight|sight/i), 'function canSee(a, b) {\n  \n}'),
        step('Only then', 'Move the enemy only when that check passes.', has(/(if|&&)[^\n]*(canSee|lineOfSight|sight)\w*\s*\(/i), 'if (canSee(enemy, player)) {\n  \n}')
    ] },
    walk: { from: 'sight', solution: MAZE + "\nconst me = { x: 1.5, y: 1.5, a: 0 };\n\nfunction setup() {\n  createCanvas(400, 400);\n}\n\nfunction wall(x, y) {\n  return MAZE[floor(y)][floor(x)] === '#';\n}\n\nfunction draw() {\n  if (keyIsDown(LEFT_ARROW)) me.a -= 0.05;\n  if (keyIsDown(RIGHT_ARROW)) me.a += 0.05;\n  let step = 0;\n  if (keyIsDown(UP_ARROW)) step = 0.05;\n  if (keyIsDown(DOWN_ARROW)) step = -0.05;\n  const x = me.x + cos(me.a) * step;\n  const y = me.y + sin(me.a) * step;\n  if (!wall(x, me.y)) me.x = x;\n  if (!wall(me.x, y)) me.y = y;\n\n  background(0);\n  noStroke();\n  for (let i = 0; i < 80; i++) {\n    const ray = me.a - 0.5 + i / 80;\n    let d = 0.02;\n    while (!wall(me.x + cos(ray) * d, me.y + sin(ray) * d)) d += 0.02;\n    const h = min(400, 300 / (d * cos(ray - me.a)));\n    fill(230 / (1 + d * 0.4));\n    rect(i * 5, 200 - h / 2, 5, h);\n  }\n}\n", steps: [
        step('Turn and walk', 'Turn and walk with the arrows.', all(/keyIsDown|keyPressed/, /cos\s*\(/, /sin\s*\(/), 'x += cos(angle) * speed;\ny += sin(angle) * speed;'),
        step('Rays', 'Cast one ray per screen strip and draw far walls shorter and darker.', function (r, c) { return /\bfor\b/.test(c) && drew(r, ['rect']).length >= 40; }, 'const h = 300 / d;\nrect(i * 5, 200 - h / 2, 5, h);')
    ] },
    decorate: { from: 'walk', steps: [
        step('Sky and floor', 'Add a sky and a floor.', function (r) { return drew(r, ['rect']).filter(function (x) { return x.a[2] >= r.w - 10; }).length >= 2; }, 'rect(0, 0, width, 200);\nrect(0, 200, width, 200);'),
        step('A billboard', 'Add a billboard that always faces the player. (atan2 gives the direction to it.)', has(/atan2|billboard|sprite/i), 'const angle = atan2(thing.y - me.y, thing.x - me.x) - me.a;')
    ] },
    solar: { base: sketch('', '', '  background(0);').replace('400, 400);', '400, 400, WEBGL);'), solution: "function setup() {\n  createCanvas(400, 400, WEBGL);\n}\n\nfunction draw() {\n  background(0);\n  noStroke();\n  lights();\n  fill(255, 200, 0);\n  sphere(50);\n  rotateY(frameCount * 0.02);\n  translate(130, 0, 0);\n  fill(60, 130, 255);\n  sphere(18);\n}\n", steps: [
        step('The sun', 'Draw the sun in the middle.', all(/WEBGL/, /sphere\s*\(/), 'sphere(50);'),
        step('A planet', 'Make a planet orbit it.', function (r, c) { return n(c, /sphere\s*\(/g) >= 2 && /translate\s*\(/.test(c) && /rotate[XYZ]?\s*\(|cos\s*\(/.test(c); }, 'rotateY(frameCount * 0.02);\ntranslate(130, 0, 0);')
    ] },
    room: { base: sketch('', '', '  background(30);\n  orbitControl();').replace('400, 400);', '400, 400, WEBGL);'), solution: "function setup() {\n  createCanvas(400, 400, WEBGL);\n}\n\nfunction draw() {\n  background(30);\n  orbitControl();\n  lights();\n  rotateX(-0.5);\n  fill(180, 140, 100);\n  translate(0, 100, 0);\n  box(320, 10, 320);\n  translate(0, -70, 0);\n  fill(150, 90, 50);\n  box(120, 10, 80);\n  for (const x of [-50, 50]) {\n    for (const z of [-30, 30]) {\n      push();\n      translate(x, 32, z);\n      box(10, 55, 10);\n      pop();\n    }\n  }\n}\n", steps: [
        step('The floor', 'Make a floor from a flat box.', all(/WEBGL/, /box\s*\(/), 'translate(0, 100, 0);\nbox(320, 10, 320);'),
        step('A table', 'Put a table in the room.', function (r, c) { return n(c, /box\s*\(/g) >= 3; }, 'box(120, 10, 80); // the top, then the legs')
    ] },
    crates: { base: sketch('', '', '  background(30);').replace('400, 400);', '400, 400, WEBGL);'), solution: "const me = { x: -100, z: 0, s: 30 };\nconst crate = { x: 0, z: 0, s: 40 };\n\nfunction setup() {\n  createCanvas(400, 400, WEBGL);\n}\n\nfunction touching(a, b) {\n  return abs(a.x - b.x) < (a.s + b.s) / 2 && abs(a.z - b.z) < (a.s + b.s) / 2;\n}\n\nfunction draw() {\n  let dx = 0;\n  let dz = 0;\n  if (keyIsDown(LEFT_ARROW)) dx = -3;\n  if (keyIsDown(RIGHT_ARROW)) dx = 3;\n  if (keyIsDown(UP_ARROW)) dz = -3;\n  if (keyIsDown(DOWN_ARROW)) dz = 3;\n  me.x += dx;\n  me.z += dz;\n  if (touching(me, crate)) {\n    crate.x += dx;\n    crate.z += dz;\n  }\n\n  background(30);\n  lights();\n  rotateX(-0.7);\n  for (const b of [me, crate]) {\n    push();\n    translate(b.x, 0, b.z);\n    fill(b === me ? color(60, 130, 255) : color(180, 120, 60));\n    box(b.s);\n    pop();\n  }\n}\n", steps: [
        step('Touching', 'Write a check for whether two boxes touch.', all(/(touch|collid|hit|overlap)\w*/i, /abs\s*\(|<[^\n]*&&/), 'function touching(a, b) {\n  return abs(a.x - b.x) < (a.s + b.s) / 2;\n}'),
        step('Move', 'Move the player with the arrows.', all(/keyIsDown|keyPressed/, /ARROW|Arrow/), 'if (keyIsDown(LEFT_ARROW)) me.x -= 3;'),
        step('Push', 'Touching a crate pushes it.', has(/if\s*\([^\n]*(touch|collid|hit|overlap)\w*/i), 'if (touching(me, crate)) {\n  \n}')
    ] }
};

// ---- the parts that build on the one before: the same program with the new lines in ----
var SEE = [
    "// DDA: go from a to b one grid line at a time, stopping at a wall",
    "function canSee(a, b) {",
    "  const dx = b.x - a.x;",
    "  const dy = b.y - a.y;",
    "  const sx = dx < 0 ? -1 : 1;",
    "  const sy = dy < 0 ? -1 : 1;",
    "  const tx = dx === 0 ? Infinity : abs(1 / dx);",
    "  const ty = dy === 0 ? Infinity : abs(1 / dy);",
    "  let x = a.x;",
    "  let y = a.y;",
    "  let nx = tx / 2;",
    "  let ny = ty / 2;",
    "  while (x !== b.x || y !== b.y) {",
    "    if (nx < ny) {",
    "      x += sx;",
    "      nx += tx;",
    "    } else {",
    "      y += sy;",
    "      ny += ty;",
    "    }",
    "    if (MAZE[y][x] === '#') return false;",
    "  }",
    "  return true;",
    "}"].join('\n');
apps.bridgemoves.solution = apps.bridge.solution.replace("  noStroke();", "  noStroke();\n  bridgeY -= 2;\n  if (bridgeY < -20) {\n    bridgeY = 400;\n  }");
apps.bridgeslides.solution = apps.bridge.solution.replace("let carX = 20;\nlet bridgeY = 340;", "let carX = 0;\nlet bridgeY = 400;").replace("  noStroke();", "  noStroke();\n  if (carX > 20 && bridgeY > roadY) {\n    bridgeY -= 4;\n  }\n  if (carX < sideW - 65 || bridgeY <= roadY) {\n    carX += 2;\n  }");
apps.sight.solution = apps.enemy.solution.replace("if (frameCount % 30 === 0) {", "if (frameCount % 30 === 0 && canSee(enemy, player)) {").replace("// A*:", SEE + "\n\n// A*:");
apps.decorate.solution = apps.walk.solution
    .replace("  background(0);\n  noStroke();", "  noStroke();\n  fill(90, 120, 170);\n  rect(0, 0, width, 200);\n  fill(70, 55, 45);\n  rect(0, 200, width, 200);\n  const depth = [];")
    .replace("    const h = min(400", "    depth[i] = d;\n    const h = min(400")
    .replace("    rect(i * 5, 200 - h / 2, 5, h);\n  }", "    rect(i * 5, 200 - h / 2, 5, h);\n  }\n\n  // A lamp that always faces you, hidden when a wall is nearer\n  const lamp = { x: 8.5, y: 8.5 };\n  let angle = atan2(lamp.y - me.y, lamp.x - me.x) - me.a;\n  angle = atan2(sin(angle), cos(angle));\n  const far = dist(me.x, me.y, lamp.x, lamp.y);\n  const sx = (angle + 0.5) * 400;\n  if (abs(angle) < 0.5 && far < depth[floor(sx / 5)]) {\n    fill(255, 220, 80);\n    circle(sx, 200, min(200, 150 / far));\n  }");

// ---- the challenges: open, with a list nobody grades ----
var MAKER = [
    "// A maze made by recursive backtracking: grid[y][x] is 1 for a wall",
    "const SIZE = 15;",
    "const grid = [];",
    "",
    "function carve(x, y) {",
    "  grid[y][x] = 0;",
    "  for (const [dx, dy] of shuffle([[2, 0], [-2, 0], [0, 2], [0, -2]])) {",
    "    const nx = x + dx;",
    "    const ny = y + dy;",
    "    if (ny > 0 && ny < SIZE - 1 && nx > 0 && nx < SIZE - 1 && grid[ny][nx] === 1) {",
    "      grid[y + dy / 2][x + dx / 2] = 0;",
    "      carve(nx, ny);",
    "    }",
    "  }",
    "}",
    "",
    "function setup() {",
    "  createCanvas(400, 400);",
    "  for (let y = 0; y < SIZE; y++) grid.push(new Array(SIZE).fill(1));",
    "  carve(1, 1);",
    "}",
    "",
    "function draw() {",
    "  background(20);",
    "  noStroke();",
    "  fill(120);",
    "  const cell = width / SIZE;",
    "  for (let y = 0; y < SIZE; y++) {",
    "    for (let x = 0; x < SIZE; x++) {",
    "      if (grid[y][x] === 1) square(x * cell, y * cell, cell);",
    "    }",
    "  }",
    "}"].join('\n') + '\n';

var challenges = {
    beautiful: { from: 'paint', say: 'Decorate your snowman and make him yours.', groups: [['', ['A face', 'Arms', 'A decoration']]], ideas: 'a top hat, a scarf, a better background.' },
    animated: { from: 'beautiful', say: 'Bring your snowman to life.', groups: [['', ['Something moves on its own', 'An if statement changes something', 'A variable you made']]], ideas: 'falling snow, waving arms, a slow melt.' },
    clicker: { base: EMPTY, say: 'Make a clicker game.', groups: [['', ['Something to click', 'A score on screen', 'Something to buy or unlock', 'It changes as the score grows']]], ideas: 'bake cookies, grow a tree, hatch a dragon.' },
    platformer: { base: EMPTY, say: 'The super project: a huge platformer.', groups: [['', ['A player that jumps with gravity', 'Levels stored in arrays', 'At least three levels', 'A class for at least one thing', 'Something that hurts you', 'Something to collect', 'A way to win']]], ideas: 'gravity flips, or the floor is made of time.' },
    horror: { base: MAKER, say: 'A maze horror game. The maze maker is given.', groups: [['', ['A raycast maze', 'Something that hunts you', 'It uses line of sight', 'A way to escape', 'Something that builds dread']]], ideas: 'a dying flashlight, footsteps, a map you can only read standing still.' },
    platformer3d: { base: sketch('', '', '  background(30);').replace('400, 400);', '400, 400, WEBGL);'), say: 'A platformer in 3D.', groups: [['', ['A camera that follows the player', 'Gravity and jumping', '3D collision with platforms', 'A goal']]], ideas: 'sky islands, a climbing tower, a marble run.' },
    final: { base: EMPTY, say: 'Any idea and any style, as long as it checks every box.', groups: [
        ['Looks', ['A background with depth (3 or more layers)', 'A character made from 5 or more shapes, including a triangle, arc or quad', 'Something that animates on its own', 'Works on any canvas size']],
        ['Screens', ['A title screen with the game\u2019s name', 'How to play, inside the game', 'Win and lose screens', 'Restart without reloading']],
        ['Play', ['The mouse does something', 'The keyboard does something', 'A goal and a way to fail', 'A score, timer or health bar', 'It gets harder as you go', 'Something random', 'Two kinds of collision', 'One surprise']],
        ['Code', ['let and const, each where it makes sense', 'if, else if and else', 'A loop through an array', 'A drawing function used more than once', 'A function that returns a value', 'A class with 3 or more objects']],
        ['Level up and make it yours', ['Pick 3: vectors, Perlin noise, A*, raycasting, 3D, random level or maze', 'One mechanic the course never showed', 'Someone played it and you changed something because of them']]
    ], ideas: 'past runs replay as ghosts, or clap to reveal the walls.' }
};

return { units: units, apps: apps, challenges: challenges, empty: EMPTY };
})();
