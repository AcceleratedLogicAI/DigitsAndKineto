/* [2026-12-26] Little pictures beside the documentation entries, like Khan Academy had. All drawn
   here (nobody else's art). DKDocIcon(entry) -> an <svg> string for { name, cat }. An entry with
   no picture of its own gets one by its category, so new entries have one too. */
(function (root) {
    'use strict';
    // ---- shapes, in a 40 x 40 box. currentColor is the picture's color ----
    function svg(inner) { return '<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>'; }
    var soft = ' fill="currentColor" fill-opacity=".28"';
    var solid = ' fill="currentColor" stroke="none"';
    function rect(x, y, w, h, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (more || '') + '/>'; }
    function circle(x, y, r, more) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + (more || '') + '/>'; }
    function path(d, more) { return '<path d="' + d + '"' + (more || '') + '/>'; }
    function words(t, size) {
        t = String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return '<text x="20" y="21" text-anchor="middle" dominant-baseline="middle" font-family="ui-monospace,Consolas,monospace" font-weight="700" font-size="' + (size || 15) + '"' + solid + '>' + t + '</text>';
    }
    var dash = ' stroke-dasharray="4 4"';

    var ART = {
        rect: rect(7, 11, 26, 18, soft),
        square: rect(9, 9, 22, 22, soft),
        round: rect(7, 10, 26, 20, ' rx="8"' + soft),
        circle: circle(20, 20, 13, soft),
        ellipse: '<ellipse cx="20" cy="20" rx="15" ry="10"' + soft + '/>',
        line: path('M9 31L31 9') + circle(9, 31, 2.5, solid) + circle(31, 9, 2.5, solid),
        point: circle(20, 20, 4.5, solid),
        triangle: path('M20 8L33 31H7Z', soft),
        quad: path('M11 10L33 13L28 31L6 27Z', soft),
        arc: path('M20 20H34A14 14 0 1 0 20 34Z', soft),
        curve: path('M6 30C10 2 26 40 34 10') + circle(6, 30, 2.5, solid) + circle(34, 10, 2.5, solid),
        handles: path('M7 30C10 8 30 8 33 30') + path('M7 30L12 9M33 30L28 9', ' stroke-width="1.4"') + circle(12, 9, 3) + circle(28, 9, 3),
        shape: path('M20 6L33 16L28 32H12L7 16Z', soft),
        dots: path('M8 29L17 11L32 16L27 31Z', ' stroke-width="1.4"' + dash) + circle(8, 29, 3.2, solid) + circle(17, 11, 3.2, solid) + circle(32, 16, 3.2, solid) + circle(27, 31, 3.2, solid),
        mode: rect(8, 10, 24, 20, soft) + path('M20 15V25M15 20H25'),
        ovalmode: '<ellipse cx="20" cy="20" rx="13" ry="10"' + soft + '/>' + path('M20 15V25M15 20H25'),
        smooth: path('M7 33L33 7', ' stroke-width="5"') + path('M7 24L24 7', ' stroke-width="1.6"'),

        bg: rect(5, 7, 30, 26, ' rx="4"' + solid + ' fill-opacity=".85"'),
        fill: path('M9 18L20 7L31 18L20 29Z', soft) + path('M10 19H30L20 29Z', solid) + path('M33 26c3 4 4 6 2 8s-5 0-4-3z', solid),
        noFill: rect(8, 10, 24, 20, dash),
        stroke: rect(9, 11, 22, 18, ' stroke-width="5"'),
        noStroke: rect(8, 10, 24, 20, ' fill="currentColor" fill-opacity=".55" stroke="none"'),
        weight: path('M8 11H32', ' stroke-width="1.5"') + path('M8 20H32', ' stroke-width="3.5"') + path('M8 30H32', ' stroke-width="6.5"'),
        swatches: circle(15, 15, 9, ' stroke="none" fill="#e2484d"') + circle(26, 16, 9, ' stroke="none" fill="#3aa757" fill-opacity=".9"') + circle(20, 26, 9, ' stroke="none" fill="#3b82f6" fill-opacity=".9"'),
        red: circle(20, 20, 13, ' stroke="none" fill="#e2484d"'),
        green: circle(20, 20, 13, ' stroke="none" fill="#3aa757"'),
        blue: circle(20, 20, 13, ' stroke="none" fill="#3b82f6"'),
        alpha: circle(16, 20, 10, solid) + circle(25, 20, 10, soft),
        blend: rect(6, 13, 7, 14, solid) + rect(13, 13, 7, 14, solid + ' fill-opacity=".7"') + rect(20, 13, 7, 14, solid + ' fill-opacity=".45"') + rect(27, 13, 7, 14, solid + ' fill-opacity=".2"'),
        wheel: circle(20, 20, 13) + path('M20 7V33M8.7 13.5L31.3 26.5M8.7 26.5L31.3 13.5', ' stroke-width="1.4"'),
        sun: circle(20, 20, 7, soft) + path('M20 5V8M20 32V35M5 20H8M32 20H35M9.4 9.4l2.2 2.2M28.4 28.4l2.2 2.2M30.6 9.4l-2.2 2.2M11.6 28.4l-2.2 2.2'),
        drop: path('M20 6c6 8 10 13 10 18a10 10 0 0 1-20 0c0-5 4-10 10-18z', soft),

        text: words('Aa', 19),
        textSize: words('aA', 19),
        align: path('M8 11H32M13 17H27M8 23H32M13 29H27'),
        width: words('Aa', 15) + path('M7 33H33M7 30V36M33 30V36', ' stroke-width="1.6"'),
        picture: rect(6, 9, 28, 22, ' rx="3"') + circle(14, 16, 3, solid) + path('M7 29L17 21L22 25L27 20L33 27', soft),
        pixels: rect(8, 8, 11, 11, solid) + rect(21, 8, 11, 11, soft) + rect(8, 21, 11, 11, soft) + rect(21, 21, 11, 11, solid),
        sound: path('M8 16H13L21 9V31L13 24H8Z', soft) + path('M26 15a7 7 0 0 1 0 10M30 11a13 13 0 0 1 0 18'),

        move: path('M20 6V34M6 20H34M20 6l-4 5M20 6l4 5M20 34l-4-5M20 34l4-5M6 20l5-4M6 20l5 4M34 20l-5-4M34 20l-5 4'),
        rotate: path('M31 14A13 13 0 1 0 33 22') + path('M33 8V15H26'),
        scale: rect(7, 21, 12, 12, soft) + path('M18 22L33 7M24 7H33V16'),
        layers: path('M20 7L34 14L20 21L6 14Z', soft) + path('M6 21L20 28L34 21M6 28L20 35L34 28'),
        shear: path('M13 10H35L27 30H5Z', soft),
        undo: path('M14 10L8 16L14 22') + path('M8 16H24a8 8 0 0 1 0 16H16'),

        play: circle(20, 20, 14) + path('M16 13L28 20L16 27Z', solid),
        pause: circle(20, 20, 14) + path('M16 14V26M24 14V26', ' stroke-width="4"'),
        clock: circle(20, 20, 14) + path('M20 12V20L26 24'),
        frames: rect(5, 12, 16, 16, soft) + rect(13, 12, 16, 16) + path('M32 14l4 6-4 6'),
        redraw: path('M30 13A12 12 0 1 0 32 20') + path('M32 8V15H25') + circle(20, 20, 3, solid),

        mouse: rect(12, 6, 16, 28, ' rx="8"') + path('M20 7V17M12 17H28'),
        cursor: path('M12 7L30 22L22 23L27 32L23 34L18 25L12 30Z', soft),
        click: path('M17 16L32 27L25 28L29 35L26 36L22 29L17 33Z', soft) + path('M10 16H6M12 9L9 6M19 9V5M11 23l-3 3'),
        key: rect(7, 9, 26, 22, ' rx="5"') + words('A', 14),
        keys: rect(15, 7, 10, 11, ' rx="2"' + soft) + rect(4, 21, 10, 11, ' rx="2"') + rect(15, 21, 10, 11, ' rx="2"') + rect(26, 21, 10, 11, ' rx="2"'),

        dice: rect(8, 8, 24, 24, ' rx="6"') + circle(14, 14, 2.6, solid) + circle(20, 20, 2.6, solid) + circle(26, 26, 2.6, solid),
        ruler: path('M7 30L30 7L33 10L10 33Z', soft) + path('M14 23l3 3M19 18l3 3M24 13l3 3', ' stroke-width="1.6"'),
        wave: path('M5 20c4-12 11-12 15 0s11 12 15 0'),
        jagged: path('M5 24L10 15L15 27L21 10L26 23L30 17L35 26'),
        arrow: path('M9 31L30 10M19 9H31V21'),
        angle: path('M33 31H8L27 9') + path('M19 31a11 11 0 0 0-4-8'),
        clamp: path('M12 8H8V32H12M28 8H32V32H28') + circle(20, 20, 4, solid),
        mapping: path('M7 12H33M7 29H33M13 12L25 29') + circle(13, 12, 3, solid) + circle(25, 29, 3, solid),

        loop: path('M31 16A12 12 0 0 0 9 18M9 24a12 12 0 0 0 22-2') + path('M32 8V17H23M8 32V23H17'),
        gravity: circle(20, 12, 7, soft) + path('M20 23V31M16 28l4 4 4-4M7 35H33'),
        hit: rect(6, 8, 19, 19, soft) + rect(16, 17, 18, 16, soft),
        bump: circle(14, 20, 9, soft) + circle(27, 20, 9, soft) + path('M20 5v5M20 30v5'),
        screens: rect(5, 9, 20, 15, ' rx="3"') + rect(15, 18, 20, 15, ' rx="3"' + soft),
        trophy: path('M13 8H27V16a7 7 0 0 1-14 0Z', soft) + path('M13 10H8c0 6 2 8 6 8M27 10h5c0 6-2 8-6 8M20 23V30M13 33H27'),
        sparkle: path('M15 7l3 9 9 3-9 3-3 9-3-9-9-3 9-3z', soft) + path('M30 23v10M25 28h10'),
        face: rect(8, 8, 24, 24, ' rx="7"' + soft) + circle(15, 17, 2.4, solid) + circle(25, 17, 2.4, solid) + path('M14 24q6 5 12 0'),
        tiles: path('M8 8H32V32H8ZM16 8V32M24 8V32M8 16H32M8 24H32', ' stroke-width="1.8"') + rect(8, 24, 24, 8, soft),
        enemy: path('M20 5l4 7 8-2-2 8 7 4-7 4 2 8-8-2-4 7-4-7-8 2 2-8-7-4 7-4-2-8 8 2z', soft) + circle(16, 20, 2, solid) + circle(24, 20, 2, solid),
        bullet: path('M16 14H27a6 6 0 0 1 0 12H16Z', soft) + path('M5 14h6M3 20h8M5 26h6'),
        jump: path('M7 30C11 4 27 4 31 20') + path('M26 17l5 4 3-6') + path('M5 34H35'),
        camera: rect(5, 13, 30, 20, ' rx="4"') + path('M14 13l3-5h6l3 5') + circle(20, 23, 6, soft),
        ease: path('M7 32C18 32 17 8 33 8') + path('M7 7V33H34', ' stroke-width="1.4"'),
        save: path('M8 8H27L32 13V32H8Z', soft) + rect(14, 8, 11, 8) + rect(13, 21, 14, 11),

        button: rect(5, 13, 30, 14, ' rx="7"' + soft) + path('M14 20H26'),
        slider: path('M6 20H34') + circle(24, 20, 6, ' fill="currentColor"'),
        input: rect(5, 12, 30, 16, ' rx="4"') + path('M12 16V24'),
        checkbox: rect(9, 9, 22, 22, ' rx="5"' + soft) + path('M14 20l5 5 8-10'),
        dropdown: rect(5, 12, 30, 16, ' rx="4"') + path('M23 18l4 4 4-4'),
        linkArt: path('M17 23L23 17M15 18l-4 4a6 6 0 0 0 8 8l4-4M25 22l4-4a6 6 0 0 0-8-8l-4 4'),
        list: path('M15 11H33M15 20H33M15 29H33') + circle(8, 11, 2.3, solid) + circle(8, 20, 2.3, solid) + circle(8, 29, 2.3, solid),
        table: rect(6, 9, 28, 22, ' rx="3"') + path('M6 17H34M6 24H34M17 9V31') + rect(6, 9, 28, 8, soft),
        layout: rect(5, 8, 30, 24, ' rx="3"') + path('M5 15H35M15 15V32') + rect(5, 8, 30, 7, soft),
        box: rect(5, 7, 30, 26, dash) + rect(12, 13, 16, 14, soft),
        brush: path('M30 6l4 4-14 16-6-6z', soft) + path('M14 22c-5 0-5 7-9 9 6 4 14 1 14-4'),
        bug: rect(13, 12, 14, 20, ' rx="7"' + soft) + path('M20 17V32M13 17L7 13M13 23H6M13 28l-6 4M27 17l6-4M27 23h7M27 28l6 4M16 12l-3-5M24 12l3-5'),
        warn: path('M20 6L36 33H4Z', soft) + path('M20 16v7M20 28v.4'),
        shield: path('M20 6l12 5v9c0 7-5 12-12 15-7-3-12-8-12-15v-9z', soft) + path('M15 20l4 4 7-8'),
        search: circle(17, 17, 10, soft) + path('M25 25l9 9'),
        sort: rect(7, 24, 5, 9, soft) + rect(15, 19, 5, 14, soft) + rect(23, 13, 5, 20, soft) + rect(31, 7, 4, 26, soft),
        nodes: path('M20 11L10 29M20 11L30 29', ' stroke-width="1.8"') + circle(20, 10, 5, solid) + circle(10, 30, 5, solid) + circle(30, 30, 5, solid),
        stack: rect(9, 7, 22, 7, ' rx="2"' + solid) + rect(9, 17, 22, 7, ' rx="2"' + soft) + rect(9, 27, 22, 7, ' rx="2"' + soft),
        globe: circle(20, 20, 14) + path('M6 20H34M20 6c-9 8-9 20 0 28M20 6c9 8 9 20 0 28', ' stroke-width="1.6"'),
        branch: circle(12, 9, 4, solid) + circle(12, 31, 4, solid) + circle(29, 14, 4, solid) + path('M12 13V27M29 18c0 8-10 6-17 9'),
        people: circle(14, 14, 5, soft) + circle(28, 17, 4, soft) + path('M5 32c0-12 18-12 18 0M23 26c4-6 12-4 12 4'),
        leaf: path('M8 32C8 14 20 8 33 8c0 15-8 24-22 22z', soft) + path('M9 31L24 17'),
        term: rect(5, 8, 30, 24, ' rx="4"') + path('M11 16l5 4-5 4M19 26H28'),
        bubble: path('M6 9H34V27H18L10 34V27H6Z', soft) + path('M13 16H27M13 21H22'),
        star: path('M20 6l4.2 9 9.8 1.2-7.2 6.7 2 9.7-8.8-5-8.8 5 2-9.7L6 16.2 15.8 15z', soft)
    };
    function glyph(t, size) { return words(t, size); }

    // ---- one entry: its own picture by name, then by what the name says, then by its category ----
    var NAMES = {
        rect: 'rect', square: 'square', circle: 'circle', ellipse: 'ellipse', line: 'line', point: 'point', triangle: 'triangle', quad: 'quad', arc: 'arc', 'arc modes': 'arc',
        bezier: 'handles', beginshape: 'shape', endshape: 'shape', vertex: 'dots', smooth: 'smooth', 'rect corners': 'round', 'curve points': 'dots', rectmode: 'mode', ellipsemode: 'ovalmode', imagemode: 'mode',
        curve: 'curve', curvevertex: 'curve', beziervertex: 'handles', bezierpoint: 'handles', beziertangent: 'handles', curvepoint: 'curve', curvetangent: 'curve', curvetightness: 'curve',
        background: 'bg', fill: 'fill', nofill: 'noFill', stroke: 'stroke', nostroke: 'noStroke', strokeweight: 'weight', strokecap: 'line', strokejoin: 'quad', color: 'swatches', 'color values': 'swatches',
        colormode: 'wheel', lerpcolor: 'blend', blendcolor: 'alpha', blendmode: 'alpha', red: 'red', green: 'green', blue: 'blue', alpha: 'alpha', hue: 'wheel', saturation: 'drop', brightness: 'sun', set: 'pixels', drawingcontext: 'brush',
        text: 'text', textsize: 'textSize', textleading: 'align', textalign: 'align', textfont: 'text', createfont: 'text', textwidth: 'width', textascent: 'width', textdescent: 'width', 'text boxes': 'bubble',
        image: 'picture', getimage: 'picture', loadimage: 'picture', createimage: 'picture', get: 'pixels', mask: 'alpha', tint: 'drop', filter: 'drop', loadpixels: 'pixels', 'image tricks': 'sparkle', creategraphics: 'layers',
        playsound: 'sound', getsound: 'sound', loadsound: 'sound', 'p5.sound': 'sound',
        translate: 'move', rotate: 'rotate', scale: 'scale', pushmatrix: 'layers', popmatrix: 'layers', push: 'layers', pushstyle: 'layers', shearx: 'shear', resetmatrix: 'undo', applymatrix: 'mapping',
        setup: 'play', preload: 'clock', draw: 'loop', createcanvas: 'rect', windowresized: 'scale', resizecanvas: 'scale', framerate: 'frames', framecount: 'frames', millis: 'clock', second: 'clock', deltatime: 'clock', noloop: 'pause', redraw: 'redraw',
        mousex: 'cursor', mousey: 'cursor', mouseispressed: 'mouse', mousebutton: 'mouse', mouseclicked: 'click', mousepressed: 'click', mousereleased: 'mouse', mousemoved: 'cursor', mousedragged: 'move',
        key: 'key', keycode: 'key', keypressed: 'key', keyreleased: 'key', keyispressed: 'key', keyisdown: 'key', 'keyboard controls': 'keys',
        random: 'dice', randomseed: 'dice', randomgaussian: 'dice', 'random levels': 'dice', noise: 'jagged', noiseseed: 'jagged', dist: 'ruler', mag: 'ruler', constrain: 'clamp', map: 'mapping', norm: 'mapping',
        lerp: 'mapping', sin: 'wave', cos: 'wave', atan2: 'angle', radians: 'angle', angles: 'angle', anglemode: 'angle', 'polar coordinates': 'angle', pvector: 'arrow', createvector: 'arrow', 'p5.vector': 'arrow',
        'the game loop': 'loop', 'pygame game loop': 'loop', 'velocity and gravity': 'gravity', 'rectangle collisions': 'hit', 'circle collisions': 'bump', 'pygame collisions': 'hit', 'game states': 'screens',
        'score and lives': 'trophy', 'timers and cooldowns': 'clock', particles: 'sparkle', sprites: 'face', 'tile maps': 'tiles', 'enemy movement': 'enemy', shooting: 'bullet', 'platformer jumping': 'jump',
        'camera scrolling': 'camera', easing: 'ease', 'saving progress': 'save',
        createbutton: 'button', buttons: 'button', createslider: 'slider', createinput: 'input', createp: 'align', createselect: 'dropdown', select: 'dropdown', 'select and option': 'dropdown', createcheckbox: 'checkbox', createcolorpicker: 'swatches',
        images: 'picture', links: 'linkArt', lists: 'list', tables: 'table', headings: ['H1', 17], paragraphs: 'align', 'div and span': 'box', 'forms and inputs': 'input', textarea: 'input', 'checkboxes and radio buttons': 'checkbox',
        canvas: 'brush', 'audio and video': 'play', 'box model': 'box', flexbox: 'layout', grid: 'tiles', colors: 'swatches', fonts: 'text', borders: 'mode', gradients: 'blend', animations: 'frames', transitions: 'ease', transform: 'rotate',
        rectangles: 'rect', paths: 'shape', 'arc and circles': 'arc', 'colors and gradients': 'blend', 'text on a canvas': 'text', drawimage: 'picture', transforms: 'rotate', pixels: 'pixels', 'animation loop': 'loop',
        'mouse position on a canvas': 'cursor', 'shadows and transparency': 'alpha', 'resizing a canvas': 'scale',
        stacks: 'stack', queues: 'list', 'linked lists': 'linkArt', 'hash tables': 'table', trees: 'nodes', graphs: 'nodes', '2d arrays and grids': 'tiles', '2d arrays': 'tiles', '2d lists': 'tiles',
        'the mit license': 'shield', sandboxes: 'shield', 'publishing a program': 'globe', 'how the web works': 'globe', 'spin-offs': 'branch', 'editing together': 'people', contests: 'trophy', subpages: 'layout', 'crediting other people\'s code': 'star', 'moving a program from khan academy': 'leaf', 'moving a program from another place': 'leaf',
        'import pygame': 'play', 'pygame.init() and set_mode()': 'rect', 'pygame events': 'click', 'display.flip() and clock.tick()': 'frames', 'pygame colors': 'swatches', 'pygame.draw shapes': 'shape', 'pygame rect': 'rect', 'key.get_pressed()': 'key', 'pygame mouse': 'mouse', 'pygame text and fonts': 'text', 'surface and blit()': 'layers',
        'coloring text': 'swatches', 'background colors': 'bg', 'rgb text colors': 'swatches', 'bold, underline and reset': ['B', 20],
        'number guessing game': ['?', 22], quiz: 'checkbox', 'text adventure': 'bubble', hangman: ['_a_', 14], 'rock paper scissors': 'dice', 'to-do list': 'list', calculator: ['+−', 17],
        // (ideas in code: a few characters of it)
        variables: ['x=', 17], 'variables and local': ['x=', 17], 'variables and types': ['x=', 17], functions: ['f()', 15], def: ['def', 14], methods: ['.f()', 13], 'return values': ['↩', 22], 'return': ['↩', 22],
        'if and else': ['if', 18], 'for loop': ['for', 15], 'for': ['for', 15], 'while loop': ['↻', 24], arrays: ['[ ]', 17], objects: ['{ }', 17], comments: ['//', 18], strings: ['"a"', 16], numbers: ['123', 14], booleans: ['T/F', 14],
        switch: ['⇄', 22], ternary: ['?:', 18], recursion: ['↻f', 16], constants: ['PI', 17], pi: ['π', 24], abs: ['|x|', 15], floor: ['⌊x⌋', 14], sqrt: ['√', 24], pow: ['x²', 19], min: ['min', 14],
        println: 'term', 'console.log': 'term', 'print()': 'term', 'input()': 'bubble', 'console.writeline()': 'term', cout: 'term', cin: 'bubble', 'main()': 'play', debugging: 'bug',
        'reading an error message': 'warn', 'reading compiler messages': 'warn', 'common mistakes': 'warn', 'infinite loops': ['∞', 26], 'big o': ['O(n)', 12], binary: ['0101', 12], 'hexadecimal and colors': ['#F0A', 12],
        'linear search': 'search', 'binary search': 'search', 'bubble sort': 'sort', 'selection sort': 'sort', 'insertion sort': 'sort', 'merge sort': 'sort', 'quick sort': 'sort', shuffling: 'dice', pathfinding: 'branch', 'flood fill': 'fill',
        'breadth-first search': 'nodes', 'depth-first search': 'nodes', 'program.restart': 'redraw', restart: 'redraw', 'program.getvotes() and comments': 'star', 'codelab.getvotes() and comments': 'star'
    };
    var CATS = {
        'drawing shapes': 'shape', colors: 'swatches', text: 'text', images: 'picture', sound: 'sound', transforms: 'move', animation: 'frames', 'mouse and keyboard': 'cursor', math: ['∑', 22], curves: 'curve',
        'getting started': 'play', interface: 'button', data: 'table', 'making games': 'face', 'making programs': 'term', programming: ['{ }', 17], 'the basics': ['</>', 14], decisions: ['if', 18], loops: ['↻', 24],
        collections: ['[ ]', 17], tables: 'table', functions: ['f()', 15], methods: ['.f()', 13], modules: 'layers', errors: 'warn', classes: ['{ }', 17], objects: ['{ }', 17], memory: 'save',
        html: ['< >', 16], css: 'brush', javascript: ['JS', 17], canvas: 'brush', debugging: 'bug', 'data structures': 'nodes', algorithms: 'sort', 'computer science': ['01', 17], 'git and code lab': 'branch',
        'code lab': 'star', 'code lab and python': 'star', pygame: 'face'
    };
    var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
    function make(v) { return typeof v === 'string' ? ART[v] : glyph(v[0], v[1]); }
    function icon(e) {
        var n = String((e && e.name) || '').toLowerCase().trim(), c = String((e && e.cat) || '').toLowerCase().trim();
        var bare = n.replace(/\(\)$/, '');
        // ("colors" the CSS entry, "text" the function: the name first)
        var v = has(NAMES, n) ? NAMES[n] : has(NAMES, bare) ? NAMES[bare] : has(CATS, c) ? CATS[c] : 'star';
        return svg(make(v));
    }
    // a color for each category, the same every time (hues far apart, readable light or dark)
    var HUES = [212, 145, 28, 268, 340, 185, 45, 0];
    function hue(e) {
        var s = String((e && e.cat) || ''), h = 0;
        for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
        return HUES[h % HUES.length];
    }
    root.DKDocIcon = icon;
    root.DKDocIcon.hue = hue;
    if (typeof module !== 'undefined') module.exports = { icon: icon, hue: hue, ART: ART, NAMES: NAMES, CATS: CATS };
})(typeof window !== 'undefined' ? window : globalThis);
