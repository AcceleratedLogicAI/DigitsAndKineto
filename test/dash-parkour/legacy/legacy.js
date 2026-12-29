// Legacy Vision (DASH Parkour v1.5): the original game, inside the new one
// The drawing code is the original's ("DASH Parkour (work in progress)" by Digitsofpi and
// Kineto). It runs on the new game's screen, sound, touch buttons and parties: the host
// (dash-parkour's index.html) gives it those. The levels and physics are in legacy-core.js.
window.DashLegacy = function(P, host) {
    var Core = window.DashLegacyCore;

    // Processing, by its normal names [
    // (whole-screen boxes cover a wide screen too)
    var rect = function(x, y, w, h, r) {
        if (x === 0 && w === 600) {
            x -= wide + 5;
            w += wide * 2 + 10;
        }
        if (r) {
            P.rect(x, y, w, h, r);
        }
        else {
            P.rect(x, y, w, h);
        }
    };
    var noFill = function() {
        P.noFill.apply(P, arguments);
    };
    var noStroke = function() {
        P.noStroke.apply(P, arguments);
    };
    var strokeWeight = function() {
        P.strokeWeight.apply(P, arguments);
    };
    var ellipse = function() {
        P.ellipse.apply(P, arguments);
    };
    var arc = function() {
        P.arc.apply(P, arguments);
    };
    var line = function() {
        P.line.apply(P, arguments);
    };
    var triangle = function() {
        P.triangle.apply(P, arguments);
    };
    var quad = function() {
        P.quad.apply(P, arguments);
    };
    var point = function() {
        P.point.apply(P, arguments);
    };
    var textSize = function() {
        P.textSize.apply(P, arguments);
    };
    var textAlign = function() {
        P.textAlign.apply(P, arguments);
    };
    var textFont = function() {
        P.textFont.apply(P, arguments);
    };
    var beginShape = function() {
        P.beginShape.apply(P, arguments);
    };
    var endShape = function() {
        P.endShape.apply(P, arguments);
    };
    var vertex = function() {
        P.vertex.apply(P, arguments);
    };
    var bezierVertex = function() {
        P.bezierVertex.apply(P, arguments);
    };
    var pushMatrix = function() {
        P.pushMatrix.apply(P, arguments);
    };
    var popMatrix = function() {
        P.popMatrix.apply(P, arguments);
    };
    var pushStyle = function() {
        P.pushStyle.apply(P, arguments);
    };
    var popStyle = function() {
        P.popStyle.apply(P, arguments);
    };
    var translate = function() {
        P.translate.apply(P, arguments);
    };
    var rotate = function() {
        P.rotate.apply(P, arguments);
    };
    var scale = function() {
        P.scale.apply(P, arguments);
    };
    var rectMode = function() {
        P.rectMode.apply(P, arguments);
    };
    var color = function() {
        return P.color.apply(P, arguments);
    };
    var dist = function(a, b, c, d) {
        return Math.sqrt((a - c) * (a - c) + (b - d) * (b - d));
    };
    var constrain = function(v, a, b) {
        return Math.max(a, Math.min(b, v));
    };
    var sin = function(a) {
        return Math.sin(a * Math.PI / 180);
    };
    var LEFT = P.LEFT, RIGHT = P.RIGHT, UP = P.UP, DOWN = P.DOWN, CENTER = P.CENTER, BASELINE = P.BASELINE;
    var random = function(a, b) {
        return P.random(a, b);
    };
    var round = Math.round, abs = Math.abs, floor = Math.floor;
    var fill = function() {
        P.fill.apply(P, arguments);
    };
    var stroke = function() {
        P.stroke.apply(P, arguments);
    };
    var text = function(t, x, y) {
        P.text(t, x, y);
    };
    //]

    // Variables of the original art [
    var wide = 0; // how far the screen goes past 0 and 600
    var frameCount = 0;
    var currentSkin = 0;
    var uDirection = "none";
    var uFace = "norm";
    var circRot = 0;
    var drawDefault = true;
    var hurt = false;
    var world = 1;
    var level = 1;
    var zCol = 255, zColChange = 5, zBScene = 1, zLScene = 1;
    var pmcCol = 255, pmcChange = -0.625, pmFloat = 0, floatChange = 0.25, guardFloat = 0;
    var bBlink = 0, bbChange = 0, bblinkIs = false;
    var bFace = 1;
    var blCol = 140, blcChange = 0.5;
    var bIMove = 10, bIMChange = -0.3;
    var bossCycle = "moving", bossDirect = "straight", attack = [0, 0, 0, 0], attackNum = 1, countFrames = 0;
    var bX = 0, bY = 0, youX = 0, youY = 0, diveX = 0, bPlacement = 5;
    var backX = 0;
    var glitchPatch = { x: 1, range: 0 };
    var launchMove = false;
    var musicOn = false;
    var checkS = 0;
    var endCircleY = 400, lvlEndCol = 0, endColChange = 1;
    var cFrames = 0, ctOpacity = 0, ctOpacity2 = 255, cutsceneX1 = 0, cutsceneY1 = 0, cutsceneS = 0, lvlX = 0, lvlY = 0, sceneDone = false, tScene = "";
    var xMovement = 0;
    var titleIs = false;
    // costumes that go on top of the normal Dash
    var skinHats = { 7: true, 8: true, 9: true, 10: true, 11: true, 13: true, 14: true, 15: true, 17: true };
    //]

    // The original art [

    var lvlVoucher = function(x, y, s){

        noFill();
        stroke(0);
        strokeWeight(s/20);
        fill(255, 240, 0); //First half
        beginShape();
        vertex(x-s/10, y-s/12);
        vertex(x-s/9, y-s/6);
        vertex(x-s/4.5, y-s/7);
        vertex(x-s/4.5, y-s/12);
        vertex(x-s/2.8, y-s/20);
        vertex(x-s/2.6, y-s/8);
        vertex(x-s/1.9, y-s/13);
        vertex(x-s/2, y);
        bezierVertex(x-s/2, y, x-s/4, y+s/2, x, y+s/5);
        bezierVertex(x+s/20, y+s/5, x-s/10, y+s/5, x-s/10, y-s/15);
        endShape();

        fill(255, 0, 0); //Circle in the middle
        noStroke();
        ellipse(x-s/15, y+s/4, s/7, s/7);

        stroke(0);
        //Second Half
        fill(255, 150, 0);
        beginShape();
        vertex(x+s/10, y-s/25);
        vertex(x+s/9, y-s/8);
        vertex(x+s/4, y-s/10);
        vertex(x+s/4.2, y-s/30);
        vertex(x+s/2.7, y-s/60);
        vertex(x+s/2.5, y-s/12);
        vertex(x+s/2, y-s/19);
        bezierVertex(x+s/2, y, x+s/3, y+s/2, x-s/6, y+s/3.4);
        bezierVertex(x-s/5, y+s/3.4, x+s/20, y+s/3, x+s/10, y-s/25);
        endShape();

    };

    var bossEye = function(x, y, s, way){

        if(way === "left"){

            fill(0);
            noStroke();
            arc(x, y, s, s*2.5, 0, 220);
            stroke(0);
            noFill();
            strokeWeight(s/3);
            line(x-s/3, y-s/1.4, x+s/2.3, y);
            fill(255);
            noStroke();
            triangle(x-s/4, y-s/2, x, y, x+s/3, y);

        }
        else if(way === "right"){

            fill(0);
            noStroke();
            arc(x, y, s, s*2.5, -40, 180);
            stroke(0);
            noFill();
            strokeWeight(s/3);
            line(x-s/2.5, y, x+s/3, y-s/1.4);
            fill(255);
            noStroke();
            triangle(x-s/4, y, x, y, x+s/3, y-s/1.8);

        }

    };

    function drawHat(x, y, s){

        rectMode(LEFT);
        fill(31, 30, 30);
        noStroke();
        rect(x-s/20, y-s/7.8, s+s/10, s/5, s/50);
        rect(x+s/10, y-s/1.4, s/1.2, s/1.4, s/50);

        fill(194, 4, 4);
        rect(x+s/10, y-s/4.4, s/1.2, s/10);

        fill(51, 51, 51);
        rect(x+s/2.2, y-s/1.4, s/10, s/2);

        fill(255, 0, 0);
        rect(x+s/2.45, y-s/4.4, s/5, s/10);

        fill(255);
        textSize(s/2);
        textAlign(LEFT);
        text("π", x+s/3, y-s/3.5);
        rectMode(LEFT);
    }

    function drawPixelArt(startX, startY, pixelSize) {
        var canvasData; // Variable to hold the pixel art data

        // Helper function to flip the pixel art data horizontally
        function flipArray(canvasData) {
            var flippedData = []; // Array to hold flipped data
            for (var i = 0; i < canvasData.length; i++) {
                // Reverse each line of pixels (horizontal flip)
                var reversedLine = canvasData[i].split('').reverse().join('');
                flippedData.push(reversedLine); // Add the flipped line to flippedData
            }
            return flippedData; // Return the flipped data
        }

        // Select canvasData based on the toggle state

            // Define pixel art data for the first animation state
            canvasData = [
                "---rrrrrrrrrrrrrr---",
                "-rrrrrrrrrrrrrrrrrr-",
                "-rrrrrrrrrrrrrrrrrr-",
                "rrrrrrrrrrrrrrrrrrrr",
                "rrrrrrrrrrrrrrrrrrrr",
                "rrrrwwwwrrrrrrwwwwrr",
                "rrrrwwbbrrrrrrwwbbrr",
                "rrrrwwbbrrrrrrwwbbrr",
                "rrrrwwwwrrrrrrwwwwrr",
                "rrrrrrrrrrrrrrrrrrrr",
                "rrrrrrrrrrrrrrrrrrrr",
                "rrrrrrrrrrrrrrrrrrrr",
                "rrrrrrrrrrrrrrrrrrrr",
                "rrrrrrbbbbbbbbbbbrrr",
                "rrrrrrbbbbbbbbbbbrrr",
                "rrrrrrrbbbbbbbbbrrrr",
                "rrrrrrrrbbbbbbbrrrrr",
                "-rrrrrrrrrrrrrrrrrr-",
                "-rrrrrrrrrrrrrrrrrr-",
                "---rrrrrrrrrrrrrr---",

            ];

        // Flip the pixel art data horizontally if the direction is set to "left"
        if (uDirection === "left") {
            canvasData = flipArray(canvasData);
        }

        // Define a color map to map characters to colors
        var colorMap = {
            "b": color(0, 0, 0),     // Black
            "y": color(240, 221, 12),  // Yellow
            "r": color(255, 0, 0),  // Red
            "w": color(255, 255, 255),   // White
        };

        // Iterate through each row of the pixel art data
        for (var rowIndex = 0; rowIndex < canvasData.length; rowIndex++) {
            // Iterate through each character in the current row
            for (var columnIndex = 0; columnIndex < canvasData[rowIndex].length; columnIndex++) {
                // Get the specific character to draw
                var currentChar = canvasData[rowIndex][columnIndex];

                // Only draw the block if the character is not a hyphen (which indicates empty space)
                if (currentChar !== "-") {
                    // Disable outline for pixel blocks
                    noStroke();
                    // Set the fill color based on the character's corresponding color in the color map
                    fill(colorMap[currentChar]);

                    // Draw the rectangle at the calculated position based on startX, startY,
                    // and the current row and column index
                    rect(startX + columnIndex * pixelSize, startY + rowIndex * pixelSize, pixelSize, pixelSize);
                }
            }
        }
    }

    var you = function(x, y, s, skin){

        //Setting the draw Defaults to true for some skins
        if(skin === 0 || skin === 2 || skin === 20 || skin === 19 || skinHats[skin]){

            drawDefault = true;

        }
        else{

            drawDefault = false;

        }

        //Normal Skin [
        if(drawDefault === true){
            noStroke(); fill(255, 0, 0); rect(x, y, s, s,s/3); if(uDirection === "left"){ fill(255); ellipse(x+(s/6), y+(s/3), s/3, s/3); ellipse(x+(s/10)*7, y+(s/3), s/3, s/3); fill(0); ellipse(x+(s/7.5), y+s/3, s/5.5, s/5.5); ellipse(x+s/1.5, y+s/3, s/5.5, s/5.5); if(uFace === "norm"){ noFill(); stroke(0, 0, 0, 255); strokeWeight(s/20); arc(x+s/2.3, y+(s/10)*7, s/2, s/3.5, 0, 180); } if(uFace === "open"){ fill(0); stroke(0, 0, 0, 255); strokeWeight(s/20); arc(x+s/2.3, y+(s/10)*7, s/2, s/3.5, 0, 180); line(x+s/5.5, y+s/1.45, x+s/1.5, y+s/1.45); } } if(uDirection === "right"){ fill(255); ellipse(x+(s/3.8), y+(s/3), s/3, s/3); ellipse(x+(s/8.5)*7, y+(s/3), s/3, s/3); fill(0); ellipse(x+(s/1.18), y+s/3, s/5.5, s/5.5); ellipse(x+s/3.5, y+s/3, s/5.5, s/5.5); if(uFace === "norm"){ noFill(); stroke(0, 0, 0, 255); strokeWeight(s/20); arc(x+s/1.8, y+(s/10)*7, s/2, s/3.5, 0, 180); } if(uFace === "open"){ fill(0); stroke(0, 0, 0, 255); strokeWeight(s/20); arc(x+s/1.8, y+(s/10)*7, s/2, s/3.5, 0, 180); line(x+s/3.2, y+s/1.45, x+s/1.25, y+s/1.45); } } if(uDirection === "up"){ fill(255); ellipse(x+(s/4.2), y+(s/4), s/3, s/3); ellipse(x+(s/1.3), y+(s/4), s/3, s/3); fill(0); ellipse(x+(s/4.2), y+s/5, s/5.5, s/5.5); ellipse(x+s/1.3, y+s/5, s/5.5, s/5.5); if(uFace === "norm"){ noFill(); stroke(0, 0, 0, 255); strokeWeight(s/20); arc(x+s/2, y+(s/10)*6, s/2, s/3.5, 0, 180); } if(uFace === "open"){ fill(0); stroke(0, 0, 0, 255); strokeWeight(s/20); arc(x+s/2, y+(s/10)*6, s/2, s/3.5, 0, 180); line(x+s/4, y+s/1.73, x+s/1.35, y+s/1.73); } } if(uDirection === "down"){ fill(255); ellipse(x+(s/4.2), y+(s/2.5), s/3, s/3); ellipse(x+(s/1.3), y+(s/2.5), s/3, s/3); fill(0); ellipse(x+(s/4.2), y+s/2.25, s/5.5, s/5.5); ellipse(x+s/1.3, y+s/2.25, s/5.5, s/5.5); if(uFace === "norm"){ noFill(); stroke(0, 0, 0, 255); strokeWeight(s/20); arc(x+s/2, y+(s/10)*7.5, s/2, s/3.5, 0, 180); } if(uFace === "open"){ fill(0); stroke(0, 0, 0); strokeWeight(s/20); arc(x+s/2, y+(s/10)*7.5, s/2, s/3.5, 0, 180); line(x+s/4, y+s/1.35, x+s/1.35, y+s/1.35); } } if(uDirection === "up-right"){ fill(255); ellipse(x+(s/3.8), y+(s/4), s/3, s/3); ellipse(x+(s/8.5)*7, y+(s/4), s/3, s/3); fill(0); ellipse(x+(s/1.18), y+s/5, s/5.5, s/5.5); ellipse(x+s/3.5, y+s/5, s/5.5, s/5.5); if(uFace === "norm"){ noFill(); stroke(0, 0, 0, 255); strokeWeight(s/20); arc(x+s/1.8, y+(s/10)*6, s/2, s/3.5, 0, 180); } if(uFace === "open"){ fill(0); stroke(0, 0, 0, 255); strokeWeight(s/20); arc(x+s/1.8, y+(s/10)*6, s/2, s/3.5, 0, 180); line(x+s/3.2, y+s/1.73, x+s/1.25, y+s/1.73); } } if(uDirection === "up-left"){ fill(255); ellipse(x+(s/6), y+(s/4), s/3, s/3); ellipse(x+(s/10)*7, y+(s/4), s/3, s/3); fill(0); ellipse(x+(s/7.5), y+s/5, s/5.5, s/5.5); ellipse(x+s/1.5, y+s/5, s/5.5, s/5.5); if(uFace === "norm"){ noFill(); stroke(0, 0, 0, 255); strokeWeight(s/20); arc(x+s/2.3, y+(s/10)*6, s/2, s/3.5, 0, 180); } if(uFace === "open"){ fill(0); stroke(0, 0, 0, 255); strokeWeight(s/20); arc(x+s/2.3, y+(s/10)*6, s/2, s/3.5, 0, 180); line(x+s/5.5, y+s/1.73, x+s/1.5, y+s/1.73); } } if(uDirection === "down-right"){ fill(255); ellipse(x+(s/3.8), y+(s/2.5), s/3, s/3); ellipse(x+(s/8.5)*7, y+(s/2.5), s/3, s/3); fill(0); ellipse(x+(s/1.18), y+s/2.25, s/5.5, s/5.5); ellipse(x+s/3.5, y+s/2.25, s/5.5, s/5.5); if(uFace === "norm"){ noFill(); stroke(0, 0, 0, 255); strokeWeight(s/20); arc(x+s/1.8, y+(s/10)*7.5, s/2, s/3.5, 0, 180); } if(uFace === "open"){ fill(0); stroke(0, 0, 0); strokeWeight(s/20); arc(x+s/1.8, y+(s/10)*7.5, s/2, s/3.5, 0, 180); line(x+s/3.2, y+s/1.35, x+s/1.25, y+s/1.35); } } if(uDirection === "down-left"){ fill(255); ellipse(x+(s/6), y+(s/2.5), s/3, s/3); ellipse(x+(s/10)*7, y+(s/2.5), s/3, s/3); fill(0); ellipse(x+(s/7.5), y+s/2.25, s/5.5, s/5.5); ellipse(x+s/1.5, y+s/2.25, s/5.5, s/5.5); if(uFace === "norm"){ noFill(); stroke(0, 0, 0, 255); strokeWeight(s/20); arc(x+s/2.3, y+(s/10)*7.5, s/2, s/3.5, 0, 180); } if(uFace === "open"){ fill(0); stroke(0, 0, 0); strokeWeight(s/20); arc(x+s/2.3, y+(s/10)*7.5, s/2, s/3.5, 0, 180); line(x+s/5.5, y+s/1.35, x+s/1.5, y+s/1.35); } } if(uDirection === "none"){ fill(255); ellipse(x+(s/4.2), y+(s/3), s/3, s/3); ellipse(x+(s/1.3), y+(s/3), s/3, s/3); fill(0); ellipse(x+(s/4.2), y+s/3, s/5.5, s/5.5); ellipse(x+s/1.3, y+s/3, s/5.5, s/5.5); if(uFace === "norm"){ noFill(); stroke(0, 0, 0, 255); strokeWeight(s/20); arc(x+s/2, y+(s/10)*7, s/2, s/3.5, 0, 180); } if(uFace === "open"){ fill(0); stroke(0, 0, 0); strokeWeight(s/20); arc(x+s/2, y+(s/10)*7, s/2, s/3.5, 0, 180); line(x+s/4, y+s/1.45, x+s/1.35, y+s/1.45); } }
            }
        //]

        //Classic skin
        if(skin === 1){
            fill(255, 0, 0);
            noStroke();
            rect(x,y,s,s);
        }

        //Chef skin
        else if(skin === 2){
        stroke(0);
        //chef hat
        fill(255);
        ellipse(x+s, y-s/3, s/1.5, s/1.5);
        ellipse(x, y-s/3, s/1.5, s/1.5);
        ellipse(x+s/2, y-s/2, s/1.5, s/1.5);
        noStroke();
        rect(x, y-s/2, s, s/1.6);
        stroke(0);
        line(x, y+s/7, x, y-s/4);
        line(x+s, y+s/7, x+s, y-s/4);
        line(x, y+s/8, x+s, y+s/8);

        }

        //Sphere Costume
        else if(skin === 4){

            fill(255, 0, 0);
            noStroke();
            ellipse(x+s/2,y+s/2,s,s);

            stroke(0);
            strokeWeight(2);
            noFill();
            arc(x+s/2, y+s/2, s/3, s/3, circRot-180, circRot);
            noStroke();

            //The Different Shade Thingies
            fill(255);
            if(uDirection === "none"){

                ellipse(x+s/1.5, y+s/3, s/6, s/4);

            }
            if(uDirection === "right"){

                ellipse(x+s/1.4, y+s/3, s/6, s/4);

            }
            if(uDirection === "left"){

                ellipse(x+s/1.7, y+s/3, s/6, s/4);

            }
            if(uDirection === "up"){

                ellipse(x+s/1.5, y+s/2.5, s/6, s/4);

            }
            if(uDirection === "down"){

                ellipse(x+s/1.5, y+s/4, s/6, s/4);

            }
            if(uDirection === "up-right"){

                ellipse(x+s/1.4, y+s/2.5, s/6, s/4);

            }
            if(uDirection === "up-left"){

                ellipse(x+s/1.7, y+s/2.5, s/6, s/4);

            }
            if(uDirection === "down-left"){

                ellipse(x+s/1.7, y+s/4, s/6, s/4);

            }
            if(uDirection === "down-right"){

                ellipse(x+s/1.7, y+s/4, s/6, s/4);

            }

        }

        //Tower Guard (Area 1) skin
        else if (skin === 5){

            if(uDirection === "none"){

            fill(130);
            noStroke();
            rect(x+s/10, y-s/4, s/1.2, s*1.25, s/3);
            rect(x-s/4, y+s/2, s, s/4, s/3);
            rect(x+s/4, y, s, s/4, s/3);
            bossEye(x+s/3.5, y+s/20, s/4, "left");
            bossEye(x+s/1.4, y+s/20, s/4, "right");

            }
            if(uDirection === "left"){

            fill(130);
            noStroke();
            rect(x+s/10, y-s/4, s/1.2, s*1.25, s/3);
            rect(x-s/6, y+s/2, s, s/4, s/3);
            rect(x+s/6, y, s, s/4, s/3);
            bossEye(x+s/4.5, y+s/20, s/4, "left");
            bossEye(x+s/1.6, y+s/20, s/4, "right");

            }
            if(uDirection === "up-left"){

            fill(130);
            noStroke();
            rect(x+s/10, y-s/4, s/1.2, s*1.25, s/3);
            rect(x-s/6, y+s/2, s, s/4, s/3);
            rect(x+s/6, y, s, s/4, s/3);
            bossEye(x+s/4.5, y+s/50, s/4, "left");
            bossEye(x+s/1.6, y+s/50, s/4, "right");

            }
            if(uDirection === "right"){

            fill(130);
            noStroke();
            rect(x+s/10, y-s/4, s/1.2, s*1.25, s/3);
            rect(x-s/6, y+s/2, s, s/4, s/3);
            rect(x+s/6, y, s, s/4, s/3);
            bossEye(x+s/3, y+s/20, s/4, "left");
            bossEye(x+s/1.3, y+s/20, s/4, "right");

            }
            if(uDirection === "up-right"){

            fill(130);
            noStroke();
            rect(x+s/10, y-s/4, s/1.2, s*1.25, s/3);
            rect(x-s/6, y+s/2, s, s/4, s/3);
            rect(x+s/6, y, s, s/4, s/3);
            bossEye(x+s/3, y+s/50, s/4, "left");
            bossEye(x+s/1.3, y+s/50, s/4, "right");

            }
            if(uDirection === "up"){

            fill(130);
            noStroke();
            rect(x+s/10, y-s/4, s/1.2, s*1.25, s/3);
            rect(x-s/4, y+s/2, s, s/4, s/3);
            rect(x+s/4, y, s, s/4, s/3);
            bossEye(x+s/3.5, y+s/50, s/4, "left");
            bossEye(x+s/1.4, y+s/50, s/4, "right");

            }

        }

        //Boing Costume
        else if(skin === 6){

            noStroke();
            fill(50, 100, 180);
            rect(x, y, s, s,s/3);

        if(uDirection === "left"){

        fill(255, 255, 0);
        ellipse(x+s/4, y+s/3, s/5, s/2);
        ellipse(x+s/1.75, y+s/3, s/5, s/2);

        stroke(0, 150, 0);
        noFill();
        strokeWeight(s/10);
        arc(x+s/5, y+s/1.1, s/1.25, s*1.3, 180, 239);
        arc(x+s/1.5, y+s/1.1, s, s*1.3, 301, 360);

    }

        if(uDirection === "right"){

        fill(255, 255, 0);
        ellipse(x+s/2.25, y+s/3, s/5, s/2);
        ellipse(x+s/1.3, y+s/3, s/5, s/2);

        stroke(0, 150, 0);
        noFill();
        strokeWeight(s/10);
        arc(x+s/3, y+s/1.1, s, s*1.3, 180, 239);
        arc(x+s/1.25, y+s/1.1, s/1.25, s*1.3, 301, 360);

    }

        if(uDirection === "up"){

        fill(255, 255, 0);
        ellipse(x+s/3, y+s/4, s/5, s/2);
        ellipse(x+s/1.5, y+s/4, s/5, s/2);

        stroke(0, 150, 0);
        noFill();
        strokeWeight(s/10);
        arc(x+s/3.5, y+s/1.2, s, s*1.3, 180, 239);
        arc(x+s/1.4, y+s/1.2, s, s*1.3, 301, 360);

    }

        if(uDirection === "down"){

        fill(255, 255, 0);
        ellipse(x+s/3, y+s/2, s/5, s/2);
        ellipse(x+s/1.5, y+s/2, s/5, s/2);

        stroke(0, 150, 0);
        noFill();
        strokeWeight(s/10);
        arc(x+s/3.5, y+s, s, s*1.3, 180, 239);
        arc(x+s/1.4, y+s, s, s*1.3, 301, 360);

    }

        if(uDirection === "up-right"){

        fill(255, 255, 0);
        ellipse(x+s/2.25, y+s/4, s/5, s/2);
        ellipse(x+s/1.3, y+s/4, s/5, s/2);

        stroke(0, 150, 0);
        noFill();
        strokeWeight(s/10);
        arc(x+s/3, y+s/1.2, s, s*1.3, 180, 239);
        arc(x+s/1.25, y+s/1.2, s/1.25, s*1.3, 301, 360);

    }

        if(uDirection === "up-left"){

        fill(255, 255, 0);
        ellipse(x+s/4, y+s/4, s/5, s/2);
        ellipse(x+s/1.75, y+s/4, s/5, s/2);

        stroke(0, 150, 0);
        noFill();
        strokeWeight(s/10);
        arc(x+s/5, y+s/1.2, s/1.25, s*1.3, 180, 239);
        arc(x+s/1.5, y+s/1.2, s, s*1.3, 301, 360);

    }

        if(uDirection === "down-right"){

        fill(255, 255, 0);
        ellipse(x+s/2.25, y+s/2, s/5, s/2);
        ellipse(x+s/1.3, y+s/2, s/5, s/2);

        stroke(0, 150, 0);
        noFill();
        strokeWeight(s/10);
        arc(x+s/3, y+s, s, s*1.3, 180, 239);
        arc(x+s/1.25, y+s, s/1.25, s*1.3, 301, 360);

    }

        if(uDirection === "down-left"){

        fill(255, 255, 0);
        ellipse(x+s/4, y+s/2, s/5, s/2);
        ellipse(x+s/1.75, y+s/2, s/5, s/2);

        stroke(0, 150, 0);
        noFill();
        strokeWeight(s/10);
        arc(x+s/5, y+s, s/1.25, s*1.3, 180, 239);
        arc(x+s/1.5, y+s, s, s*1.3, 301, 360);

    }

        if(uDirection === "none"){

        fill(255, 255, 0);
        ellipse(x+s/3, y+s/3, s/5, s/2);
        ellipse(x+s/1.5, y+s/3, s/5, s/2);

        stroke(0, 150, 0);
        noFill();
        strokeWeight(s/10);
        arc(x+s/3.5, y+s/1.1, s, s*1.3, 180, 239);
        arc(x+s/1.4, y+s/1.1, s, s*1.3, 301, 360);

    }

        }

        //8-bit Dash
        else if(skin === 16){

            drawPixelArt(x, y, s/20);

        }

        //Kineto Skin [
        if(skin === 18){
            if(uDirection === "none"){ noStroke(); fill(255); rect(x-s*0.125, y-s*0.05, s*0.25, s*0.25); strokeWeight(1); stroke(0, 180, 255); fill(0, 190, 255); arc(x+s*0.02, y+s*0.08, s*0.43, s*0.4, 180, 360); fill(0, 150, 255); stroke(0, 180, 255); arc(x-s*0.11, y+s*0.08, s*0.43, s*0.4, 180, 360); fill(0); ellipse(x-s*0.05, y-s*0.01, s*0.09, s*0.09); ellipse(x+s*0.05, y-s*0.01, s*0.09, s*0.09); fill(0, 150, 255); stroke(0, 180, 255); arc(x-s*0.13, y-s*0.05, s*0.2, s*0.35, 120, 300); noStroke(); fill(255); ellipse(x-s*0.09, y-s*0.22, s*0.2, s*0.07); ellipse(x+s*0.09, y-s*0.22, s*0.2, s*0.07); triangle(x-s*0.05, y-s*0.26, x-s*0.06, y-s*0.22, x-s*0.04, y-s*0.22); triangle(x+s*0.05, y-s*0.26, x+s*0.06, y-s*0.22, x+s*0.04, y-s*0.22); fill(0, 150, 255); stroke(0, 180, 255); triangle(x-s*0.06, y-s*0.3, x-s*0.09, y-s*0.23, x-s*0.03, y-s*0.23); triangle(x+s*0.06, y-s*0.3, x+s*0.09, y-s*0.23, x+s*0.03, y-s*0.23); strokeWeight(1); arc(x-s*0.09, y-s*0.22, s*0.12, s*0.2, 0, 180); arc(x+s*0.09, y-s*0.22, s*0.12, s*0.2, 0, 180); } if(uDirection === "left"){ noStroke(); fill(255); rect(x-s*0.125, y-s*0.05, s*0.25, s*0.25); strokeWeight(1); stroke(0, 180, 255); fill(0, 150, 255); arc(x-s*0.13, y+s*0.08, s*0.43, s*0.4, 180, 360); fill(0, 190, 255); stroke(0, 180, 255); arc(x+s*0.1, y+s*0.08, s*0.43, s*0.4, 180, 360); fill(0); ellipse(x-s*0.06, y-s*0.01, s*0.09, s*0.09); ellipse(x+s*0.03, y-s*0.01, s*0.09, s*0.09); fill(0, 150, 255); stroke(0, 180, 255); arc(x-s*0.14, y-s*0.05, s*0.2, s*0.35, 120, 300); noStroke(); fill(255); ellipse(x-s*0.09, y-s*0.22, s*0.2, s*0.07); ellipse(x+s*0.09, y-s*0.22, s*0.2, s*0.07); triangle(x-s*0.05, y-s*0.26, x-s*0.06, y-s*0.22, x-s*0.04, y-s*0.22); triangle(x+s*0.05, y-s*0.26, x+s*0.06, y-s*0.22, x+s*0.04, y-s*0.22); fill(0, 150, 255); stroke(0, 180, 255); triangle(x-s*0.06, y-s*0.3, x-s*0.09, y-s*0.23, x-s*0.03, y-s*0.23); triangle(x+s*0.06, y-s*0.3, x+s*0.09, y-s*0.23, x+s*0.03, y-s*0.23); strokeWeight(1); arc(x-s*0.09, y-s*0.22, s*0.12, s*0.2, 0, 180); arc(x+s*0.09, y-s*0.22, s*0.12, s*0.2, 0, 180); } if(uDirection === "right"){ noStroke(); fill(255); rect(x-s*0.125, y-s*0.05, s*0.25, s*0.25); strokeWeight(1); stroke(0, 180, 255); fill(0, 190, 255); arc(x-s*0.13, y+s*0.08, s*0.43, s*0.4, 180, 360); fill(0, 150, 255); stroke(0, 180, 255); arc(x+s*0.1, y+s*0.08, s*0.43, s*0.4, 180, 360); fill(0); ellipse(x+s*0.06, y-s*0.01, s*0.09, s*0.09); ellipse(x-s*0.03, y-s*0.01, s*0.09, s*0.09); fill(0, 150, 255); stroke(0, 180, 255); arc(x-s*0.14, y-s*0.05, s*0.2, s*0.35, 120, 300); noStroke(); fill(255); ellipse(x-s*0.09, y-s*0.22, s*0.2, s*0.07); ellipse(x+s*0.09, y-s*0.22, s*0.2, s*0.07); triangle(x-s*0.05, y-s*0.26, x-s*0.06, y-s*0.22, x-s*0.04, y-s*0.22); triangle(x+s*0.05, y-s*0.26, x+s*0.06, y-s*0.22, x+s*0.04, y-s*0.22); fill(0, 150, 255); stroke(0, 180, 255); triangle(x-s*0.06, y-s*0.3, x-s*0.09, y-s*0.23, x-s*0.03, y-s*0.23); triangle(x+s*0.06, y-s*0.3, x+s*0.09, y-s*0.23, x+s*0.03, y-s*0.23); strokeWeight(1); arc(x-s*0.09, y-s*0.22, s*0.12, s*0.2, 0, 180); arc(x+s*0.09, y-s*0.22, s*0.12, s*0.2, 0, 180); } if(uDirection === "up"){ noStroke(); fill(255); rect(x-s*0.125, y-s*0.05, s*0.25, s*0.25); strokeWeight(1); stroke(0, 180, 255); fill(0, 190, 255); arc(x+s*0.02, y+s*0.08, s*0.43, s*0.4, 180, 360); fill(0, 150, 255); stroke(0, 180, 255); arc(x-s*0.11, y+s*0.08, s*0.43, s*0.4, 180, 360); fill(0); ellipse(x-s*0.05, y-s*0.01, s*0.09, s*0.09); ellipse(x+s*0.05, y-s*0.01, s*0.09, s*0.09); fill(0, 150, 255); stroke(0, 180, 255); arc(x-s*0.13, y-s*0.05, s*0.2, s*0.35, 120, 300); noStroke(); fill(255); ellipse(x-s*0.09, y-s*0.22, s*0.2, s*0.07); ellipse(x+s*0.09, y-s*0.22, s*0.2, s*0.07); triangle(x-s*0.05, y-s*0.26, x-s*0.06, y-s*0.22, x-s*0.04, y-s*0.22); triangle(x+s*0.05, y-s*0.26, x+s*0.06, y-s*0.22, x+s*0.04, y-s*0.22); fill(0, 150, 255); stroke(0, 180, 255); triangle(x-s*0.06, y-s*0.3, x-s*0.09, y-s*0.23, x-s*0.03, y-s*0.23); triangle(x+s*0.06, y-s*0.3, x+s*0.09, y-s*0.23, x+s*0.03, y-s*0.23); strokeWeight(1); arc(x-s*0.09, y-s*0.22, s*0.12, s*0.2, 0, 180); arc(x+s*0.09, y-s*0.22, s*0.12, s*0.2, 0, 180); } if(uDirection === "up-left"){ noStroke(); fill(255); rect(x-s*0.125, y-s*0.05, s*0.25, s*0.25); strokeWeight(1); stroke(0, 180, 255); fill(0, 150, 255); arc(x-s*0.13, y+s*0.08, s*0.43, s*0.4, 180, 360); fill(0, 190, 255); stroke(0, 180, 255); arc(x+s*0.1, y+s*0.08, s*0.43, s*0.4, 180, 360); fill(0); ellipse(x-s*0.06, y-s*0.01, s*0.09, s*0.09); ellipse(x+s*0.03, y-s*0.01, s*0.09, s*0.09); fill(0, 150, 255); stroke(0, 180, 255); arc(x-s*0.14, y-s*0.05, s*0.2, s*0.35, 120, 300); noStroke(); fill(255); ellipse(x-s*0.09, y-s*0.22, s*0.2, s*0.07); ellipse(x+s*0.09, y-s*0.22, s*0.2, s*0.07); triangle(x-s*0.05, y-s*0.26, x-s*0.06, y-s*0.22, x-s*0.04, y-s*0.22); triangle(x+s*0.05, y-s*0.26, x+s*0.06, y-s*0.22, x+s*0.04, y-s*0.22); fill(0, 150, 255); stroke(0, 180, 255); triangle(x-s*0.06, y-s*0.3, x-s*0.09, y-s*0.23, x-s*0.03, y-s*0.23); triangle(x+s*0.06, y-s*0.3, x+s*0.09, y-s*0.23, x+s*0.03, y-s*0.23); strokeWeight(1); arc(x-s*0.09, y-s*0.22, s*0.12, s*0.2, 0, 180); arc(x+s*0.09, y-s*0.22, s*0.12, s*0.2, 0, 180); } if(uDirection === "up-right"){ noStroke(); fill(255); rect(x-s*0.125, y-s*0.05, s*0.25, s*0.25); strokeWeight(1); stroke(0, 180, 255); fill(0, 190, 255); arc(x-s*0.13, y+s*0.08, s*0.43, s*0.4, 180, 360); fill(0, 150, 255); stroke(0, 180, 255); arc(x+s*0.1, y+s*0.08, s*0.43, s*0.4, 180, 360); fill(0); ellipse(x+s*0.06, y-s*0.01, s*0.09, s*0.09); ellipse(x-s*0.03, y-s*0.01, s*0.09, s*0.09); fill(0, 150, 255); stroke(0, 180, 255); arc(x-s*0.14, y-s*0.05, s*0.2, s*0.35, 120, 300); noStroke(); fill(255); ellipse(x-s*0.09, y-s*0.22, s*0.2, s*0.07); ellipse(x+s*0.09, y-s*0.22, s*0.2, s*0.07); triangle(x-s*0.05, y-s*0.26, x-s*0.06, y-s*0.22, x-s*0.04, y-s*0.22); triangle(x+s*0.05, y-s*0.26, x+s*0.06, y-s*0.22, x+s*0.04, y-s*0.22); fill(0, 150, 255); stroke(0, 180, 255); triangle(x-s*0.06, y-s*0.3, x-s*0.09, y-s*0.23, x-s*0.03, y-s*0.23); triangle(x+s*0.06, y-s*0.3, x+s*0.09, y-s*0.23, x+s*0.03, y-s*0.23); strokeWeight(1); arc(x-s*0.09, y-s*0.22, s*0.12, s*0.2, 0, 180); arc(x+s*0.09, y-s*0.22, s*0.12, s*0.2, 0, 180); }}
            //]

        //Digitsofpi Skin (Credit to Vicioustrex)
        else if(skin === 19){

            //Digit Animation is at top of function

            if(uDirection === "down" || uDirection === "down-right" || uDirection === "down-left"){

                drawHat(x, y-s/6, s);

            }
            else{
            drawHat(x, y, s);
            }

        }

        // Champion skin
        else if (skin === 20){

        // crown
        noStroke();
        fill(255, 230, 0);
        rect(x,y-s/10,s,s/5,s);
        rect(x,y-s/4,s/10,s/4,s);
        rect(x+s/1.1,y-s/4,s/10,s/4,s);
        rect(x+s/2.25,y-s/3,s/10,s/3,s);
        rect(x+s/4.5,y-s/4,s/10,s/4,s);
        rect(x+s/1.4,y-s/4,s/10,s/4,s);
        fill(0, 64, 255);
        ellipse(x+s/2,y,s/8,s/4);
        }

    };

    var bIcicle = function(x, y, startX, way){

        bIcicle.x = x;
        bIcicle.y = y;

        if(way < 3 && x > startX+70){

            fill(255);
            strokeWeight(10);
            stroke(0, 200, 255, 200);
            line(x-3, y, x-15, y-bIMove/2);
            stroke(0, 200, 255, 150);
            line(x-15, y-bIMove/2, x-30, y+bIMove/2);
            stroke(0, 200, 255, 100);
            line(x-30, y+bIMove/2, x-45, y-bIMove/2);
            stroke(0, 200, 255, 50);
            line(x-60, y, x-45, y-bIMove/2);
            strokeWeight(2);
            ellipse(x, y, 15, 15);

        }
        if(way >= 3 && x < startX){

            fill(255);
            strokeWeight(10);
            stroke(0, 200, 255, 200);
            line(x+3, y, x+15, y-bIMove/2);
            stroke(0, 200, 255, 150);
            line(x+15, y-bIMove/2, x+30, y+bIMove/2);
            stroke(0, 200, 255, 100);
            line(x+30, y+bIMove/2, x+45, y-bIMove/2);
            stroke(0, 200, 255, 50);
            line(x+60, y, x+45, y-bIMove/2);
            strokeWeight(2);
            ellipse(x, y, 15, 15);

        }

    };

    var parkMast = function(x, y, s, direct){

        //Cape
        fill(0, 0, pmcCol);
        noStroke();
        triangle(x-s/5, y+s/5.5, x+s/2, y-s/2.25, x+s*1.2, y+s/5.5);
        arc(x-s/36, y+s/5.5, s/3, s/10, 90, 220);
        arc(x+s*1.03, y+s/5.5, s/3, s/10, -40, 90);
        rect(x-s/30, y+s/8, s*1.1, s/9.5);

        //Body
        fill(255, 100, 255);
        noStroke();
        quad(x+s/2, y-s/2.25, x+s, y, x+s/2, y+s/2.25, x, y);

        //Eyes[

        //Non-fainted Irises (i think)
        if(bossCycle !== "vulnerable"){

            fill(255);
            arc(x+s/3, y-s/10, s/7.5, s/4, -20, 230);
            arc(x+s/1.5, y-s/10, s/7.5, s/4, -50, 200);

            triangle(x+s/3.5, y-s/5, x+s/3, y-s/10, x+s/2.5, y-s/7);
            triangle(x+s/1.4, y-s/5, x+s/1.5, y-s/10, x+s/1.66, y-s/7);

        }

        //Non-fainted pupils
        if(direct === "right" && bossCycle !== "vulnerable"){

            fill(0);
            ellipse(x+s/2.8, y-s/13, s/12, s/12);
            ellipse(x+s/1.45, y-s/13, s/12, s/12);

        }
        else if(direct === "left" && bossCycle !== "vulnerable"){

            fill(0);
            ellipse(x+s/3.2, y-s/13, s/12, s/12);
            ellipse(x+s/1.55, y-s/13, s/12, s/12);

        }
        else if(bossCycle !== "vulnerable"){

            fill(0);
            ellipse(x+s/3, y-s/13, s/12, s/12);
            ellipse(x+s/1.5, y-s/13, s/12, s/12);

        }

        //Fainted face
        if(bossCycle === "vulnerable"){

            stroke(0);
            noFill();
            strokeWeight(5);
            line(x+s/3.7, y-s/20, x+s/2.4, y-s/7);
            line(x+s/1.35, y-s/20, x+s/1.7, y-s/7);

        }

        //The thingies that make it blink[

            //Left Eye
            fill(255, 100, 255);
            rect(x+s/4, y-s/5, s/6, bBlink);
            rect(x+s/4, y+s/15, s/6, -bBlink);

            //Right Eye
            fill(255, 100, 255);
            rect(x+s/1.75, y-s/5, s/6, bBlink);
            rect(x+s/1.75, y+s/15, s/6, -bBlink);

        //]

        //]

        //Mouth[

            if(bossCycle === "vulnerable"){

                strokeWeight(s/20);

                stroke(255, 0, 0);
                line(x+s/2, y+s/5, x+s/2, y+s/4);

                stroke(0);
                line(x+s/2.6, y+s/6, x+s/1.65, y+s/6);

            }
            else{

                if(bFace === 1){

                    stroke(0);
                    strokeWeight(s/20);
                    noFill();
                    arc(x+s/2, y+s/5, s/4, s/10, 180, 360);

                }

                else if(bFace === 2){

                    stroke(0);
                    strokeWeight(s/20);
                    arc(x+s/2, y+s/5, s/4, s/10, 180, 360);
                    line(x+s/2.6, y+s/5, x+s/1.65, y+s/5);

                }

                else if(bFace === 3){

                    stroke(0);
                    strokeWeight(s/50);
                    fill(255);
                    arc(x+s/2, y+s/5, s/4, s/10, 180, 360);
                    line(x+s/2.6, y+s/5, x+s/1.65, y+s/5);

                }

            }

        //]

        //Arms[

            if(bossCycle !== "vulnerabe") {

                //Right Arm
                fill(255, 100, 255);
                noStroke();
                triangle(x+s, y+s/6-pmFloat/4, x+s*1.2, y+s/50-pmFloat/4, x+s*1.3, y+s/9-pmFloat/4);
                quad(x+s*1.2, y+s/50-pmFloat/4, x+s*1.3, y+s/9-pmFloat/4, x+s*1.38, y+s/14-pmFloat/4, x+s*1.3, y-s/70-pmFloat/4);
                fill(0);
                triangle(x+s*1.2, y+s/50-pmFloat/4, x+s*1.3, y-s/70-pmFloat/4, x+s*1.15, y-s/7-pmFloat/4);

                //Left Arm
                fill(255, 100, 255);
                noStroke();
                triangle(x-s/80, y+s/6-pmFloat/4, x-s/5, y+s/50-pmFloat/4, x-s/3.5, y+s/9-pmFloat/4);
                quad(x-s/5, y+s/50-pmFloat/4, x-s/3.5, y+s/9-pmFloat/4, x-s/2.8, y+s/14-pmFloat/4, x-s/3.6, y-s/70-pmFloat/4);
                fill(0);
                triangle(x-s/5, y+s/50-pmFloat/4, x-s/3.6, y-s/70-pmFloat/4, x-s/7, y-s/7-pmFloat/4);

            }

        //]

    };

    var bossGuard = function(x, y, s, direct, variant){

        //Colors depeding on Area
        if(variant === 1){
            if(bossCycle === "vulnerable"){

                fill(0, 100, 255, 100);

            }
            else {
                fill(0, 100, 255);
            }
        }
        if(variant === 2){
            if(bossCycle === "vulnerable"){

                fill(0, 150, 0, 100);

            }
            else {
                fill(0, 150, 0);
            }
        }
        if(variant === 3){
            if(bossCycle === "vulnerable"){

                fill(255, 50, 0, 100);

            }
            else {
                fill(255, 50, 0);
            }
        }

        //Body
        noStroke();
        if(attack[1] === attackNum && bossCycle === "attacking" && countFrames > 180){

            strokeWeight(3);
            stroke(255, random(0, 255), 0);

        }
        quad(x+s/2, y-s/2, x+s, y, x+s/2, y+s/2, x, y);
        noStroke();

        //Hands
        if(attack[0] === attackNum && bossCycle === "attacking"){

            if(bPlacement>= 3){

                stroke(0, 255, blCol);
                strokeWeight(3);
                ellipse(x-s/8, y+s/7-guardFloat/3, s/6, s/6);
                noStroke();
                ellipse(x+s, y+s/5-guardFloat/3, s/6, s/6);
                bossDirect = "left";

            }
            else{

                bossDirect = "right";
                noStroke();
                ellipse(x-s/12, y+s/5-guardFloat/3, s/6, s/6);
                strokeWeight(3);
                stroke(0, 255, blCol);
                ellipse(x+s*1.1, y+s/7-guardFloat/3, s/6, s/6);

            }

        } //Attack 1
        else if(attack[1] === attackNum && bossCycle === "attacking"){

            if(countFrames <= 180){

                if(youX >= bX){

                    bossDirect = "right";

                }
                if(youX <= bX){

                    bossDirect = "left";

                }

                ellipse(x-s/9, y+s/7-guardFloat/3, s/6, s/6);
                ellipse(x+s*1.08, y+s/7-guardFloat/3, s/6, s/6);

            }

            else if(countFrames > 180 && diveX > bX){

                bossDirect = "right";

                strokeWeight(3);
                stroke(255, random(0, 255), 0);
                ellipse(x-s/7, y+s/6-guardFloat/3, s/6, s/6);
                ellipse(x+s*1.02, y+s/5-guardFloat/3, s/6, s/6);

            }
            else if(countFrames > 180 && diveX < bX){

                bossDirect = "left";

                strokeWeight(3);
                stroke(255, random(0, 255), 0);
                ellipse(x-s/25, y+s/5-guardFloat/3, s/6, s/6);
                ellipse(x+s*1.07, y+s/6-guardFloat/3, s/6, s/6);

            }
            else{

                ellipse(x-s/10, y+s/5-guardFloat/3, s/6, s/6);
                ellipse(x+s*1.05, y+s/5-guardFloat/3, s/6, s/6);

            }

        } //Attack 2
        else{

            ellipse(x-s/10, y+s/5-guardFloat/3, s/6, s/6);
            ellipse(x+s*1.05, y+s/5-guardFloat/3, s/6, s/6);

        } //normal

        //Eyes (they're just dots lol)
        fill(0);
        noStroke();
        if(direct === "straight"){

            ellipse(x+s/2.9, y-s/10, s/7, s/7-bBlink/2);
            ellipse(x+s/1.5, y-s/10, s/7, s/7-bBlink/2);

        }
        if(direct === "left"){

            ellipse(x+s/3.3, y-s/10, s/7, s/7-bBlink/2);
            ellipse(x+s/1.5, y-s/10, s/7, s/7-bBlink/2);

        }
        if(direct === "right"){

            ellipse(x+s/2.9, y-s/10, s/7, s/7-bBlink/2);
            ellipse(x+s/1.4, y-s/10, s/7, s/7-bBlink/2);

        }

        //Eyebrows (these show emotion)
        if(bossCycle !== "vulnerable"){

            stroke(0);
            strokeWeight(3);
            noFill();
            line(x+s/4, y-s/5, x+s/2.5, y-s/6);
            line(x+s/1.6, y-s/6, x+s/1.3, y-s/5);

        }
        else if(bossCycle === "vulnerable"){

            stroke(0);
            strokeWeight(3);
            noFill();
            line(x+s/4, y-s/6, x+s/2.5, y-s/5);
            line(x+s/1.6, y-s/5, x+s/1.3, y-s/6);

        }

        //Mouth
        if(direct === "straight"){

            arc(x+s/2, y+s/5, s/4, s/15, 180, 360);

        }
        if(direct === "left"){

            arc(x+s/2.1, y+s/5, s/4, s/15, 180, 360);

        }
        if(direct === "right"){

            arc(x+s/1.95, y+s/5, s/4, s/15, 180, 360);

        }

        //Hitbox

    };

    var dashLogo = function(x, y, s, f){

        //i know its super messy code
        //im sorry

        stroke(255, 0, 0);
        strokeWeight(s/20);
        noFill();

        // D [

        if(f<20){
            line(x+s/20, y+s/2, x+s/20, y+s/2-f*5);
        } //Long Line
        else{

            line(x+s/20, y+s/2, x+s/20, y);

        }

        if(f>=20 && f<22.5){

            line(x+s/20, y, x+s/20+((f-20)*5), y);

        } // Short Line
        else if(f>=22.5){

            line(x+s/20, y, x+s/20+s/16, y);

        }

        if(f>=22.5 && f<30){

            arc(x+s/20+s/16, y+s/4, s/2, s/2, 270, 270+(f-22.5)*21.6);

        } //Curve
        else if(f>=30){

            arc(x+s/20+s/16, y+s/4, s/2, s/2, 270, 440);

        }

        //]

        // A [

            if(f<12.5){

                line(x+s/2, y+s/2, x+s/2+f*1.12, y+s/2-f*6.672);

            }
            else{

                line(x+s/2, y+s/2, x+s/1.75, y+s/12);

            } //Left Line

            if(f>=12.5 && f<17.5){

                arc(x+s/1.54, y+s/8.5, s/6, s/4, 190, 190+((f-12.5)*32));

            }
            else if(f>=17.5){

                arc(x+s/1.54, y+s/8.5, s/6, s/4, 190, 350);

            } //Curve

            if(f>=17.5 && f<30){

                line(x+s/1.37+((f-17.5)*1.12), y+s/12+((f-17.5)*6.672), x+s/1.37, y+s/12);

            }
            else if(f>=30){

                line(x+s/1.25, y+s/2, x+s/1.37, y+s/12);

            } //Right Line

        //]

        // S [

            if(f<15){

                arc(x+s, y+s/2.7, s/3, s/4, 470-f*11.3, 470);

            }
            else{

                arc(x+s, y+s/2.7, s/3, s/4, 300, 470);

            } //Bottom Curve

            if(f>=15 && f<30){

                arc(x+s*1.12, y+s/7.5, s/3, s/4, 110, 110+(f-15)*11.3);

            }
            else if(f>=30){

                arc(x+s*1.12, y+s/7.5, s/3, s/4, 110, 280);

            } //Top Curve

        //]

        // H [

            if(f<15){

                line(x+s*1.3, y, x+s*1.3, y+f*7.5);

            }
            else{

                line(x+s*1.3, y, x+s*1.3, y+s/2);

            } //Left-Vertical Line

            if(f>=10 && f<20){

                line(x+s*1.3, y+s/4.25, x+s*1.3+(f-10)*3, y+s/4.25);

            }
            else if(f>=20){

                line(x+s*1.3, y+s/4.25, x+s*1.45, y+s/4.25);

            } //Middle-Horizontal Line

            if(f>=15 && f<30){

                line(x+s*1.55, y+s/2-(f-15)*6.5, x+s*1.55, y+s/2);

            }
            else if(f>=30){

                line(x+s*1.55, y, x+s*1.55, y+s/2);

            } //Right-Vertical Line

        //]

        // parkour [

            textAlign(CENTER, LEFT);

            if(f>35){

                fill(0);
                noStroke();
                textSize(s/5);
                text("P", x, y+s/1.3);

            } //P

            if(f>40){

                fill(0);
                noStroke();
                textSize(s/5);
                text("A", x+s/4.5, y+s/1.3);

            } //A

            if(f>45){

                fill(0);
                noStroke();
                textSize(s/5);
                text("R", x+s/2, y+s/1.3);

            } //R

            if(f>50){

                fill(0);
                noStroke();
                textSize(s/5);
                text("K", x+s/1.3, y+s/1.3);

            } //K

            if(f>55){

                fill(0);
                noStroke();
                textSize(s/5);
                text("O", x+s*1.03, y+s/1.3);

            } //O

            if(f>60){

                fill(0);
                noStroke();
                textSize(s/5);
                text("U", x+s*1.3, y+s/1.3);

            } //U

            if(f>65){

                fill(0);
                noStroke();
                textSize(s/5);
                text("R", x+s*1.54, y+s/1.3);

            } //R

        //]

        //Traingles[

            if(f>75){

                noStroke();
                triangle(x-s/5+(3/9), y+s/1.428, x-s/11.428, y+s/1.311, x-s/11.428, y+s/1.568); //Left

                triangle(x+s*1.77, y+s/1.428, x+s*1.67, y+s/1.311, x+s*1.67, y+s/1.568); // Right

            }

        //]

    };

    var zapp = function(x, y, s){

    zapp.x = x;
    zapp.y = y;

    //Glitching (for Area X) [

        if(frameCount%round(random(0,1.7)) && zapp.x >= glitchPatch.x && zapp.x <= glitchPatch.range){

            fill(255, 0, 0, 100);
            rect(x-random(8, -8), y-random(8, -8), s, s/1.5, s/3);

        } //Red glitch
        if(frameCount%round(random(0,1.7)) && zapp.x >= glitchPatch.x && zapp.x <= glitchPatch.range){

            fill(255, 255, 255, 100);
            rect(x-random(8, -8), y-random(8, -8), s, s/1.5, s/3);

        } //White glitch
        if(frameCount%round(random(0,1.7)) && zapp.x >= glitchPatch.x && zapp.x <= glitchPatch.range){

            fill(0, 0, 255, 100);
            rect(x-random(8, -8), y-random(8, -8), s, s/1.5, s/3);

        } //Blue glitch

        //]

    //Back Legs Animations
    if(zBScene === 1 && zLScene === 1){

        stroke(220, 220, 0);
        strokeWeight(s/10);
        line(x+s/4, y+s*0.75, x+s/5, y+s*0.6);
        line(x+s*0.45, y+s*0.8, x+s*0.45, y+s*0.6);
        line(x+s*0.62, y+s*0.75, x+s*0.67, y+s*0.06);

    }
    if(zBScene === 1 && zLScene === 2){

        stroke(220, 210, 0);
        strokeWeight(s/10);
        line(x+s*0.2, y+s*0.77, x+s*0.2, y+s*0.6);
        line(x+s*0.45, y+s*0.73, x+s*0.45, y+s*0.6);
        line(x+s*0.67, y+s*0.77, x+s*0.67, y+s*0.6);

    }

    if(zBScene === 2 && zLScene === 1){

        stroke(220, 210, 0);
        strokeWeight(s/10);
        line(x+s*0.35, y+s*0.75, x+s*0.3, y+s*0.6);
        line(x+s*0.53, y+s*0.8, x+s*0.53, y+s*0.6);
        line(x+s*0.72, y+s*0.75, x+s*0.75, y+s*0.6);

    }
    if(zBScene === 2 && zLScene === 2){

        stroke(220, 210, 0);
        strokeWeight(s/10);
        line(x+s*0.3, y+s*0.77, x+s*0.3, y+s*0.6);
        line(x+s*0.53, y+s*0.73, x+s*0.53, y+s*0.6);
        line(x+s*0.75, y+s*0.77, x+s*0.75, y+s*0.6);

    }

    //Body Animations
    if(zBScene === 1){

        //zLoc -=0.5;

        //Body
        fill(200, 200, 200);
        noStroke();
        rect(x, y, s, s/1.5, s/3);

        //Eyes
        fill(255, 255, 0);
        ellipse(x+s/15, y+s/4, s/8, s/8);
        ellipse(x+s/3, y+s/3.7, s/8, s/8);

        fill(255, 100, 0);
        arc(x+s/15, y+s/4, s/8, s/8, 200, 380);
        arc(x+s/3, y+s/4, s/8, s/8, 160, 340);

        //Spark
        fill(255, 255, 0);
        ellipse(x+s/2, y+s/35, s/1.5, s/9);

        noStroke();
        triangle(x+s/2.7, y-s/2.3, x+s/1.7, y, x+s/3, y);
        triangle(x+s/1.4, y-s/1.6, x+s/1.9, y, x+s/2.2, y-s/3.5);

        //Spark Dots (Orange)
        fill(255, zCol, 0);
        ellipse(x+s/1.8, y+s/20, s/20, s/20);
        ellipse(x+s/1.5, y-s/2, s/20, s/20);
        ellipse(x+s/2.6, y-s/3, s/20, s/20);
        ellipse(x+s/2, y-s/4, s/20, s/20);
        ellipse(x+s/4, y+s/40, s/20, s/20);

        //Stripe
        fill(255, 100, 0);
        triangle(x+s/1.3, y+s/3, x+s/1.03, y+s/4.5, x+s/1.03, y+s/2.3);
        ellipse(x+s/1.03, y+s/3, s/15, s/5);

    }
    if(zBScene === 2){

        //zLoc+=0.5;

        //Body
        fill(200, 200, 200);
        noStroke();
        rect(x, y, s, s/1.5, s/3);

        //Eyes
        fill(255, 255, 0);
        ellipse(x+s/1.5, y+s/3.7, s/8, s/8);
        ellipse(x+s/1.06, y+s/4, s/8, s/8);

        fill(255, 100, 0);
        arc(x+s/1.5, y+s/3.7, s/8, s/8, 200, 380);
        arc(x+s/1.06, y+s/4, s/8, s/8, 160, 340);

        //Spark
        fill(255, 255, 0);
        ellipse(x+s/2, y+s/35, s/1.5, s/9);

        noStroke();
        triangle(x+s/1.6, y-s/2.3, x+s/1.7, y, x+s/3, y);
        triangle(x+s/2.8, y-s/1.6, x+s/3, y, x+s/2, y-s/3.5);

        //Spark Dots (Orange)
        fill(255, zCol, 0);
        ellipse(x+s/2.4, y+s/20, s/20, s/20);
        ellipse(x+s/2.7, y-s/2, s/20, s/20);
        ellipse(x+s/1.7, y-s/3, s/20, s/20);
        ellipse(x+s/2.3, y-s/4, s/20, s/20);
        ellipse(x+s/1.5, y+s/40, s/20, s/20);

        //Stripe
        fill(255, 100, 0);
        triangle(x+s/5, y+s/3, x+s/30, y+s/4.5, x+s/30, y+s/2.3);
        ellipse(x+s/30, y+s/3, s/15, s/5);

    }

    //Front Legs Animations
    if(zLScene === 1){

        strokeWeight(s/10);
        stroke(255, 255, 0);
        line(x+s*0.25, y+s*0.65, x+s*0.3, y+s*0.8);
        line(x+s*0.48, y+s*0.65, x+s*0.48, y+s*0.85);
        line(x+s*0.7, y+s*0.65, x+s*0.65, y+s*0.8);

    }
    if(zLScene === 2){

        strokeWeight(s/10);
        stroke(255, 255, 0);
        line(x+s*0.25, y+s*0.65, x+s*0.25, y+s*0.85);
        line(x+s*0.48, y+s*0.65, x+s*0.48, y+s*0.8);
        line(x+s*0.7, y+s*0.65, x+s*0.7, y+s*0.85);

    }

    };

    var boing = function(x, y, s, jump){

        boing.y = y;
        boing.x = x;
        boing.point = y+s/1.05;
        boing.range = x;
        boing.size = s;

        //Glitching (for Area X) [

        if(frameCount%round(random(0,1.7)) && boing.x >= glitchPatch.x && boing.x <= glitchPatch.range){

            fill(255, 0, 0, 100);
            ellipse(x-random(8, -8), y-random(8, -8), s, s);

        } //Red glitch
        if(frameCount%round(random(0,1.7)) && boing.x >= glitchPatch.x && boing.x <= glitchPatch.range){

            fill(255, 255, 255, 100);
            ellipse(x-random(8, -8), y-random(8, -8), s, s);

        } //White glitch
        if(frameCount%round(random(0,1.7)) && boing.x >= glitchPatch.x && boing.x <= glitchPatch.range){

            fill(0, 0, 255, 100);
            ellipse(x-random(8, -8), y-random(8, -8), s, s);

        } //Blue glitch

        //]

        //Blue body
        noStroke();
        fill(50, 100, 180);
        ellipse(x, y, s, s);
        triangle(x-s/2.6, y+s/3.1, x+s/2.6, y+s/3.1, x, boing.point);

        //Eyes
        fill(255, 255, 0);
        ellipse(x-s/7, y, s/8, s/3.5);
        ellipse(x+s/7, y, s/8, s/3.5);

        //Non-Jumping arms/tentacles/whatever
        if(jump === false){

            noFill();
            stroke(0, 150, 0);
            strokeWeight(s/10);
            arc(x-s/5, y+s, s, s*1.7, 180, 239);
            arc(x-s/5, y+s, s, s*1.5, 180, 245);
            arc(x+s/5, y+s, s, s*1.7, 301, 360);
            arc(x+s/5, y+s, s, s*1.5, 297, 360);
            line(x-s/2.4, y+s/4.2, x-s/2.7, y+s/3.3);
            line(x+s/2.4, y+s/4.2, x+s/2.7, y+s/3.3);

        }

        //When the things jump
        if(jump === true){

            noFill();
            stroke(0, 150, 0);
            strokeWeight(s/10);
            arc(x-s/2, y+s, s/2, s*1.7, 200, 280);
            arc(x-s/2, y+s, s/2, s*1.5, 200, 280);
            arc(x+s/2, y+s, s/2, s*1.7, 260, 340);
            arc(x+s/2, y+s, s/2, s*1.5, 260, 340);
            line(x-s/2.2, y+s/6, x-s/2.3, y+s/3.8);
            line(x+s/2.2, y+s/6, x+s/2.3, y+s/3.8);

        }

    };

    var launcher = function(x, y, s, goToX, goToY){

        launcher.x = x;
        launcher.y = y;

        fill(200);
        noStroke();
        quad(x-(s/5), y+(s/(6+6/9)), x-s/10, y-s/10, x+s, y-s/10, x+(s+s/10), y+(s/(6+6/9)));
        ellipse(x+s/2.2, y+s/7, s*1.3, s/4);

        //Default Color
        noStroke();
        fill(0, 255, 0);


        ellipse(x+s/2.25, y-s/8.6, s*1.1, s/4);

    };

    var conveyorbelt=function(x, y, w, way){

        conveyorbelt.x = x;
        conveyorbelt.y = y-4;

        //Glitching (for Area X) [

        if(frameCount%round(random(0,1.7)) && conveyorbelt.x >= glitchPatch.x && conveyorbelt.x <= glitchPatch.range){

            fill(255, 0, 0, 100);
            rect(x-random(8, -8), y-5-random(8, -8), w, 34, 50);

        } //Red glitch
        if(frameCount%round(random(0,1.7)) && conveyorbelt.x >= glitchPatch.x && conveyorbelt.x <= glitchPatch.range){

            fill(255, 255, 255, 100);
            rect(x-random(8, -8), y-5-random(8, -8), w, 34, 50);

        } //White glitch
        if(frameCount%round(random(0,1.7)) && conveyorbelt.x >= glitchPatch.x && conveyorbelt.x <= glitchPatch.range){

            fill(0, 0, 255, 100);
            rect(x-random(8, -8), y-5-random(8, -8), w, 34, 50);

        } //Blue glitch

        //]

        fill(0);
        noStroke();
        rect(x, y-5, w, 34, 50);

        fill(100);
        rect(x+5, y, w-10, 23, 10);

        if(way === "right"){

            conveyorbelt.direction = -3;

            for(var q = 1; q*25<w-20; q++){

                stroke(255);
                noFill();
                strokeWeight(5);
                line(x+25*q-5, y+10, x+(25*q)+4, y+10);
                line(x+(25*q)+4, y+6, x+(25*q)+7, y+10);
                line(x+(25*q)+4, y+15, x+(25*q)+7, y+10);

            }

        }
        if(way === "left"){

            conveyorbelt.direction = 3;

            for(var q = 1; q*25<w-20; q++){

                stroke(255);
                noFill();
                strokeWeight(5);
                line(x+25*q, y+10, x+(25*q)+7, y+10);
                line(x+25*q, y+10, x+(25*q)+2, y+6);
                line(x+25*q, y+10, x+(25*q)+2, y+14);

            }

        }

    };

    var hyperbelt=function(x, y, w, way){

        hyperbelt.x = x;
        hyperbelt.y = y;

        //Glitching (for Area X) [

        if(frameCount%round(random(0,1.7)) && hyperbelt.x >= glitchPatch.x && hyperbelt.x <= glitchPatch.range){

            fill(255, 0, 0, 100);
            rect(x-random(8, -8), y-5-random(8, -8), w, 34, 50);

        } //Red glitch
        if(frameCount%round(random(0,1.7)) && hyperbelt.x >= glitchPatch.x && hyperbelt.x <= glitchPatch.range){

            fill(255, 255, 255, 100);
            rect(x-random(8, -8), y-5-random(8, -8), w, 34, 50);

        } //White glitch
        if(frameCount%round(random(0,1.7)) && hyperbelt.x >= glitchPatch.x && hyperbelt.x <= glitchPatch.range){

            fill(0, 0, 255, 100);
            rect(x-random(8, -8), y-5-random(8, -8), w, 34, 50);

        } //Blue glitch

        //]

        fill(255, 0, 0);
        rect(x, y-5, w, 34, 50);

        fill(100);
        noStroke();
        rect(x+5, y, w-10, 23, 10);

        if(way === "right"){

            hyperbelt.direction = -12;

            for(var q = 1; q*25<w-20; q++){

                stroke(255, 100, 0);
                noFill();
                strokeWeight(5);
                line(x+25*q, y+10, x+(25*q)+7, y+10);
                line(x+(25*q)+5, y+6, x+(25*q)+7, y+10);
                line(x+(25*q)+5, y+14, x+(25*q)+7, y+10);

            }

        }
        if(way === "left"){

            hyperbelt.direction = 12;

            for(var q = 1; q*25<w-20; q++){

                stroke(255, 100, 0);
                noFill();
                strokeWeight(5);
                line(x+25*q, y+10, x+(25*q)+7, y+10);
                line(x+25*q, y+10, x+(25*q)+2, y+6);
                line(x+25*q, y+10, x+(25*q)+2, y+14);

            }

        }

    };

    var transition = function(x, y, scene){

        noFill();

        stroke(200, 0, 0);
        strokeWeight(5);
        arc(x, y-90, 1000, 1000, 180, 360);
        strokeWeight(25);
        arc(x, y+120, 1000, 1000, 180, 360);

        stroke(0);
        strokeWeight(15);
        arc(x, y, 1000, 1000, 180, 360);

        noStroke();
        fill(0);
        ellipse(x, y+180, 1000, 950);

        noFill();

        stroke(0);
        strokeWeight(30);
        ellipse(x, y+160, 1000, 900);

        strokeWeight(15);
        arc(x, y+260, 1000, 1000, 0, 180);

        stroke(200, 0, 0);
        strokeWeight(5);
        arc(x, y+320, 1000, 1000, 0, 180);
        strokeWeight(25);
        arc(x, y+200, 1000, 1000, 0, 180);

    };

    var dropMenu = function(x, y, title, explanation, one){

        fill(255, 255, 255, 100);
        noStroke();
        rect(0, 0, 600, 600);

        fill(255, 0, 0);
        rect(x, y, 380, 380, 30); //OUTER Rect

        fill(255);
        rect(x+15, y+15, 350, 350, 20); //INNER REct

        fill(0);
        textSize(40);
        textAlign(CENTER);
        text(title, x+185, y+70);
        fill(255, 0, 0);
        rectMode(CENTER);
        rect(x+185, y+80, title.length*20, 7, 10); //Title
        rectMode(LEFT);

        fill(0);
        textSize(20);
        textAlign(LEFT);
        text(explanation, x+30, y+140); //Explanation

        textSize(15);
        text("- click to continue -", x+125, y+340);

    };

    var boss1Logo = function(x, y, s){
        noStroke();
        noStroke();
        fill(150);
        rect(x+s*3.78, y-s*2.2, s*5, s*5, s/1.5);
        rect(x-s/5, y-s/10, s*5, s/2.5, s/2);
        rect(x+s*5.5, y-s/1.5, s*5, s/2.5, s/2);
        rect(x+s*5.5, y-s*5.5, s*5, s/2.5, s/2);
        rect(x+s*5.5, y-s*6.5, s*6, s/2.5, s/2);
        rect(x-s*1.7, y-s*1.15, s*5, s/2.5, s/2);
        rect(x-s*1.2, y-s*2.2, s*14, s/2.5, s/2);
        fill(100);
        rect(x+s*3.78, y-s*3, s*5, s/1.25);
        rect(x+s*3.78, y-s*4.2, s*5, s);
        fill(150);
        rect(x+s*3.78, y-s*3.3, s*5, s/1.8, s/2);
        rect(x+s*2, y-s*3.3, s*10.3, s/2.5, s/2);
        fill(150);
        rect(x+s/3, y-s*4.35, s*1.67, s/2.5, s/2);
        rect(x+s*1.8, y-s*8.48, s*3, s/2.5, s/2);
        rect(x+s*3.78, y-s*9.5, s*5, s*5.65, s/1.5);
        rect(x+s*3.78, y-s*8, s*5, s*4.15);
        bossEye(x+s*5.25, y-s*8.2, s, "left");
        bossEye(x+s*7, y-s*8.2, s, "right");
    };

    var boss2Logo = function(x, y, s){
        noStroke();
        fill(150);
        rect(x+s*1.2, y-s*2.8, s*5.25, s*0.7, s/2);
        rect(x+s*7.7, y-s*0.99, s*5.25, s*0.7, s/2);
        rect(x-s*6, y-s*1.4, s*5.25, s*0.7, s/2);
        fill(0);
        rect(x-s*3, y-s*0.75, s/2, s*2);
        rect(x-s*3, y+s, s*4, s/2);
        rect(x+s*2, y-s*2.2, s/2, s*3);
        rect(x+s*10, y-s*0.3, s/2, s*2);
        rect(x+s*10, y+s*1.2, s*-5, s/2);
        fill(150);
        rect(x, y, s*7, s*5, s);
        bossEye(x+s*2, y+s*1.5, s, "left");
        bossEye(x+s*5, y+s*1.5, s, "right");
    };

    var boss3Logo = function(x, y, s){
        noStroke();
        fill(150);
        rect(x+s*2, y-s*4, s*8.8, s*6, s/1.5);
        rect(x, y, s*3, s, s/2);
        bossEye(x+s*4.5, y-s*1.5, s*1.5, "left");
        bossEye(x+s*8, y-s*1.5, s*1.5, "right");
    };

    var sceneIntro = function(){
        if(cFrames <= 85){
            ctOpacity+=3;
            textSize(40);
            fill(0, 0, 0, ctOpacity);
            text("One Day . . .", 310, 300);
        }
        if(cFrames > 85 && cFrames <= 170){
            ctOpacity-=4;
            textSize(40);
            fill(0, 0, 0, ctOpacity);
            text("One Day . . .", 310, 300);
        }
        if(cFrames>200 && cFrames <= 635){
            if(cFrames<=337.5){
                ctOpacity+=3;
            }
            if(cFrames>435){
                ctOpacity-=4;
            }
            fill(0, 0, 0, ctOpacity);
            textSize(40);
            text("The Famous\n\n\n\nPARKOUR MASTER\n\ncreated", 300, 150);
            if(cFrames>335){
                parkMast(230, cutsceneY1+pmFloat, 150, bossDirect);
                if(cutsceneY1<240){
                    cutsceneY1+=3;
                }
            }
        }
        if(cFrames>335 && cFrames <= 770){
            parkMast(230, cutsceneY1+pmFloat, 150, bossDirect);
            if(cFrames > 635){
                fill(255, 255, 255, ctOpacity);
                rect(170, cutsceneY1+pmFloat-100, 270, 200);
            }
            if(cutsceneY1<240){
                cutsceneY1+=3;
            }
        }
        if(cFrames>550 && cFrames <= 1165){
            if(cFrames <= 800){
                ctOpacity+=4;
            }
            fill(0, 0, 0, ctOpacity);
            textSize(40);
            text("A Parkour Challenge", 300, 200);
        }
        if(cFrames > 800 && cFrames <= 1200){
            cutsceneY1 = 0;
            if(cFrames > 800 && cFrames <= 1000){
                ctOpacity2-=2;
                ctOpacity = 255;
            }
            if(cFrames > 1000){
                ctOpacity2+=3;
                ctOpacity-=3;
            }
            noStroke();
            ground(-40, 350, 340, 400);
            ground(270, 380, 340, 400);
            lava(120, 350, 100, 400);
            spike(360, 380, 3);
            fill(255, 255, 255, ctOpacity2);
            rect(0, 300, 600, 500);
        }
        if(cFrames > 1200 && cFrames <= 1700){
            if(ctOpacity < 0){
                ctOpacity = 0;
            }
            if(cFrames > 1250 && cFrames <= 1400){
                ctOpacity += 3;
            }
            if(cFrames >1400){
                ctOpacity -= 3;
                cutsceneY1 -= 6;
            }
            if(cutsceneY1 <= 330){
                cutsceneY1+=3;
            }
            fill(0, 0, 0, ctOpacity);
            textSize(40);
            text("The Parkour\nMaster placed\nPARKOUR GUARDS\n\n\n\nin each of the three areas", 300, 150);
            bossGuard(100, cutsceneY1+guardFloat, 100, bossDirect, 1);
            bossGuard(400, cutsceneY1-guardFloat*1.5, 100, bossDirect, 2);
            bossGuard(250, cutsceneY1+guardFloat/2+30, 100, bossDirect, 3);
            if(cFrames === 1700){
                ctOpacity = 0;
            }
        }
        if(cFrames > 1700 && cFrames <= 2000){
            if(cFrames > 1700 && ctOpacity <= 255 && cFrames <= 1900){
                ctOpacity+=3;
            }
            if(cFrames > 1900){
                ctOpacity -= 3;
            }
            fill(0, 0, 0, ctOpacity);
            textSize(40);
            text("And the challenge\nwas finished", 300, 250);
            ctOpacity2 = 255;
        }
        if(cFrames > 2000 && cFrames <= 2500){
            if(cFrames <= 2100){
                ctOpacity+=3;
            }
            if(cFrames > 2150 && ctOpacity2 >= 0 && cFrames <= 2400){
                ctOpacity2-=3;
            }
            if(cFrames > 2400){
                ctOpacity -= 3;
                ctOpacity2 += 3;
            }
            fill(0, 0, 0, ctOpacity);
            textSize(40);
            text("Players tried\nto pass it...", 300, 150);
            noStroke();
            ground(-30, 370, 700, 400);
            trampoline(460, 370, 120);
            lava(100, 370, 100, 400);
            fill(0, 255, 255);
            rect(170, 310, 40, 40, 10);
            fill(255);
            ellipse(180, 323, 13, 13);
            ellipse(202, 323, 13, 13);
            fill(0);
            ellipse(203, 323, 7, 7);
            ellipse(181, 323, 7, 7);
            noFill();
            stroke(0, 0, 0, 255);
            strokeWeight(2);
            arc(192, 343, 20, 11, 210, 330);
            fill(0, 200, 0);
            noStroke();
            rect(480, 300, 40, 40, 10);
            fill(255);
            ellipse(490, 310, 13, 13);
            ellipse(512, 310, 13, 13);
            fill(0);
            ellipse(491, 308, 7, 7);
            ellipse(513, 308, 7, 7);
            noFill();
            stroke(0, 0, 0, 255);
            strokeWeight(3);
            line(492, 328, 512, 329);
            noStroke();
            fill(255, 255, 255, ctOpacity2);
            rect(0, 230, 600, 600);
        }
        if(cFrames > 2500 && cFrames <= 3050){
            if(cFrames <= 2600){
                ctOpacity+=3;
            }
            if(cFrames <= 2600 && ctOpacity2 >= 0){
                ctOpacity2-=3;
            }
            if(cFrames > 2900){
                ctOpacity -=3;
                ctOpacity2 +=3;
            }
            fill(0, 0, 0, ctOpacity);
            textSize(40);
            text("But not even one\ncould finish", 300, 150);
            noStroke();
            ground(-30, 340, 400, 400);
            ground(500, 370, 260, 400);
            fill(255, 100, 0);
            rect(140, 290, 40, 40, 10);
            strokeWeight(3);
            stroke(0);
            line(144.5, 299.5, 153.5, 306.5);
            line(153.5, 299.5, 144.5, 306.5);
            line(167.5, 299.5, 174.5, 306.5);
            line(174.5, 299.5, 167.5, 306.5);
            strokeWeight(2);
            arc(160, 323, 20, 11, 180, 360);
            noStroke();
            fill(255, 100, 255);
            rect(450, 400, 40, 40, 10);
            fill(255);
            ellipse(459, 416, 13, 13);
            ellipse(480, 416, 13, 13);
            fill(0);
            ellipse(459, 417, 5.5, 5.5);
            ellipse(480, 417, 5.5, 5.5);
            ellipse(470, 433, 20, 11);
            spike(130, 340, 3);
            fill(255, 255, 255, ctOpacity2);
            rect(0, 250, 600, 600);
        }
        if(cFrames > 3050 && cFrames <= 3450){
            if(cFrames <= 3200){
                ctOpacity +=3;
            }
            if(cFrames > 3100 && ctOpacity2 >= 0 && cFrames <= 3350){
                ctOpacity2 -=3;
            }
            if(ctOpacity2 <= 0){
                uFace = "open";
            }
            if(cFrames > 3350){
                ctOpacity -= 3;
                ctOpacity2 += 3;
            }
            fill(0, 0, 0, ctOpacity);
            textSize(40);
            text("Meet DASH\n\n\n\n\nA player determined\nto win", 300, 150);
            you(250, 220, 100);
            noStroke();
            fill(255, 255, 255, ctOpacity2);
            rect(0, 220, 600, 100);
        }
        if(cFrames > 3450 && cFrames <= 3950){
            if(cFrames <= 3600){
                ctOpacity += 3;
                ctOpacity2 = 0;
            }
            if(cFrames <= 3700 && ctOpacity2 <= 255){
                ctOpacity2 += 2;
            }
            if(cFrames === 3850){
                ctOpacity = 255;
                ctOpacity2 = 255;
            }
            if(cFrames > 3850){
                ctOpacity -= 3;
                ctOpacity2 -= 3;
            }
            fill(0, 0, 0, ctOpacity);
            textSize(40);
            text("Can he\ncomplete it?", 300, 170);
            fill(0, 0, 0, ctOpacity2);
            text("Can he become\nthe PARKOUR CHAMPION?", 300, 370);
        }
        if(cFrames > 4000){
            if(cFrames > 4200){
                ctOpacity2+=2;
            }
            ctOpacity+=2;
            fill(0, 0, 0, ctOpacity);
            textSize(40);
            text("Only time will tell", 300, 300);
            fill(0, 0, 0, ctOpacity2);
            noStroke();
            rect(0, 0, 600, 600);
        }
        if(cFrames > 4360){
            sceneDone = true;
            if(clipIs === true){
                tScene = "clips";
            }
            else{
                tScene = "title";
            }
        }
    };

    var sceneBoss1 = function(){
        w1back(backX, 100);
        if(cFrames === 1){
            ctOpacity = 255;
        }
        if(cFrames > 1 && cFrames <= 385){
            w1back(backX, 100);
            tower1(100-cutsceneX1, 500+cutsceneY1, 400);
            cutsceneX1++;
            cutsceneY1++;
            fill(255, 255, 255, ctOpacity);
            rect(0, 0, 600, 600);
            if(cFrames <= 128.5){
                ctOpacity-=2;
            }
            if(cFrames > 256){
                ctOpacity+=2;
                ctOpacity2 = 255;
            }
        }
        if(cFrames > 400 && cFrames <= 660){
            cutsceneS = 300;
            if(cFrames <= 530){
                ctOpacity2-=2;
            }
            if(cFrames > 530){
                ctOpacity2+=2;
            }
            lvlY = 850;
            tower1(-2700-cutsceneX1, lvlY+cutsceneY1, 400);
            fill(255, 255, 255, ctOpacity2);
            rect(0, 0, 600, 600);
            cutsceneX1-=2;
            cutsceneY1--;
        }
        if(cFrames > 660){
            lvlY = 450;
            if(cFrames <= 800){
                ctOpacity2 = 0;
            }
            tower1(110, lvlY, cutsceneS);
            if(cutsceneS>30){
                cutsceneS-=6;
            }
        }
        if(cFrames > 800){
            fill(0, 0, 0, ctOpacity2);
            rect(0, 0, 600, 600);
            ctOpacity2++;
        }
        if(cFrames > 1055){
            sceneDone = true;
        }
    };

    var sceneGuard1 = function(){
        w1back(backX, 100);
        //Initial shaking
        if(cFrames <= 90){
            lvlY = 4125.400000000001;
            cutsceneY1 = 600;
            lvlX = -2250;
            tower1(lvlX, lvlY + random(0, 6), 400);
            you(285, 295+random(-3, 3), 30, currentSkin);
            uDirection = "none";
        }
        else if(cFrames > 120){
            uDirection = "right";
        }
        //Parkour Guard Rising Up
        if(cFrames > 90 && cFrames <= 430){
            uDirection = "right";
            you(285, 295, 30, currentSkin);
            tower1(lvlX, lvlY, 400);
            if(cFrames === 100){
                cutsceneX1 = -150;
            }
            if(cutsceneY1>=250 && cFrames > 120){
                cutsceneY1-=3;
            }
        }
        //The Text that shows up (The BLUE GUARD)
        if(cFrames > 230){
            bossDirect = "left";
            fill(255, 0, 0);
            textAlign(CENTER);
            textSize(22.5);
            text("The                     GUARD", cutsceneX1, 250+guardFloat/4);
            fill(0, 100, 255);
            text("DIAMOND", cutsceneX1-20, 250+guardFloat/4);
            if(cutsceneX1 < 310 && cFrames <= 250){
                cutsceneX1+=30;
            }
            if(cutsceneX1 > -150 && cFrames > 370){
                cutsceneX1-=30;
            }
        }
        if(cFrames > 430){
            tower1(lvlX, lvlY, 400);
            you(285, 300, 30, currentSkin);
            if(lvlY <= 5000){
                lvlY+=5;
            }
        }
        bossGuard(460, cutsceneY1+guardFloat, 70, bossDirect, 1);
        //Ending
        if(cFrames > 550){
            sceneDone = true;
        }
    };

    var sceneArea1 = function(){
        if(cFrames <= 400){
            w1back(backX, 100);
            if(ctOpacity < 255 && cFrames <= 150){
                ctOpacity+=2;
            }
            if(ctOpacity2 > 0 && cFrames <= 150){
                ctOpacity2-=2;
            }
            if(ctOpacity > 0 && cFrames >= 250){
                ctOpacity -= 2;
            }
            if(ctOpacity2 < 255 && cFrames >= 250){
                ctOpacity2 += 2;
            }
            ground(300, 400, 400, 200);
            lava(460, 400, 100, 200);
            uDirection = "right";
            you(350, 360, 40, currentSkin);
            noStroke();
            fill(255, 255, 255, ctOpacity2);
            rect(0, 0, 600, 600);
            fill(0, 0, 0, ctOpacity);
            textSize(37);
            text("And So,\nDash had finished\nArea One....", 300, 150);
        }
        if(cFrames > 400 && cFrames <= 800){
            w2back(backX, 100);
            if(cFrames <= 550 && ctOpacity < 255){
                ctOpacity += 2;
            }
            if(cFrames <= 550 && ctOpacity2 > 0){
                ctOpacity2 -= 2;
            }
            if(cFrames > 650 && ctOpacity > 0){
                ctOpacity-=2;
            }
            if(cFrames > 650 && ctOpacity2 < 255){
                ctOpacity2+=2;
            }
            fill(30);
            noStroke();
            rect(120, 400, 360, 200, 20);
            rect(30, 320, 180, 35, 10);
            rect(90, 320, 10, 120, 5);
            rect(90, 430, 120, 10, 5);
            rect(420, 350, 180, 35, 10);
            rect(510, 350, 10, 120, 5);
            rect(400, 460, 120, 10, 5);
            rect(220, 250, 190, 35, 10);
            rect(300, 250, 10, 220, 5);
            bossEye(220, 460, 30, "left");
            bossEye(370, 460, 30, "right");
            fill(255, 255, 255, ctOpacity2);
            rect(0, 0, 600, 600);
            fill(0, 0, 0, ctOpacity);
            textSize(37);
            text("...Unlocking a new\npart of the Challenge", 300, 150);
        }
        if(cFrames > 800 && cFrames <= 1400){
            if(cFrames <= 1100 && ctOpacity < 510){
                ctOpacity += 2;
            }
            if(cFrames <= 1100 && ctOpacity2 > 0){
                ctOpacity2--;
            }
            if(cFrames > 1100 && ctOpacity > 0){
                ctOpacity -= 3;
            }
            if(cFrames > 1100 && ctOpacity2 < 255){
                ctOpacity2 ++;
            }
            w2back(backX, 100);
            ground(-10, 350, 620, 300);
            spike(-10, 350, 5);
            trampoline(420, 350, 120);
            lava(500, 350, 130, 500);
            you(275, 310, 40, currentSkin);
            fill(255, 255, 255, ctOpacity2);
            noStroke();
            rect(0, 0, 600, 600);
            fill(0, 0, 0, ctOpacity);
            textSize(37);
            text("This area will\nbe more difficult,", 300, 140);
            fill(0, 0, 0, ctOpacity-255);
            text("and will require a\nlot more skill", 300, 440);
        }
        if(cFrames > 1400){
            if(cFrames <= 1700 && ctOpacity < 255){
                ctOpacity ++;
            }
            if(cFrames <= 1700 && ctOpacity2 > 0){
                ctOpacity2 --;
            }
            w2back(backX, 100);
            fill(40);
            noStroke();
            rect(400, 320, 100, 40, 10);
            rect(360, 300, 50, 10, 5);
            rect(490, 305, 50, 10, 5);
            rect(430, 280, 50, 10, 5);
            rect(230, 320, 110, 30, 10);
            rect(530, 250, 90, 20, 5);
            rect(530, 350, 40, 20, 5);
            ground(-10, 440, 370, 500);
            fill(255, 0, 0);
            rect(250, 400, 40, 40, 10);
            fill(255, 255, 255, ctOpacity2);
            rect(0, 0, 600, 600);
            fill(0, 0, 0, ctOpacity);
            textSize(37);
            text("Will Dash be able\nto progress any farther?", 300, 180);
        }
        if(cFrames > 1900){
            sceneDone = true;
        }
    };

    var sceneBoss2 = function(){
        w2back(backX, 100);
        //Setting the white rect to 255
        if(cFrames === 1){
            ctOpacity = 255;
            cutsceneX1 = 0;
            cutsceneY1 = 0;
        }
        //First scene
        if(cFrames > 1 && cFrames <= 385){
            w2back(backX, 100);
            tower2(500+cutsceneX1, 800, 400);
            cutsceneX1+=2;
            fill(255, 255, 255, ctOpacity);
            rect(0, 0, 600, 600);
            if(cFrames <= 128.5){
                ctOpacity-=2;
            }
            if(cFrames > 256){
                ctOpacity+=2;
                ctOpacity2 = 255;
            }
        }
        //Second scene
        if(cFrames > 400 && cFrames <= 660){
            lvlX = 200;
            lvlY = 800;
            cutsceneS = 300;
            if(cFrames <= 530){
                ctOpacity2-=2;
            }
            if(cFrames > 530){
                ctOpacity2+=2;
            }
            tower2(-2000+cutsceneX1, 1200+cutsceneY1, 400);
            fill(255, 255, 255, ctOpacity2);
            rect(0, 0, 600, 600);
            cutsceneX1-=3;
            cutsceneY1++;
        }
        //Third scene
        if(cFrames > 660){
            lvlY = 340;
            if(cFrames <= 800){
                ctOpacity2 = 0;
            }
            tower2(210, lvlY, cutsceneS);
            if(cutsceneS>30){
                cutsceneS-=6;
            }
        }
        //Fade out
        if(cFrames > 800){
            fill(0, 0, 0, ctOpacity2);
            rect(0, 0, 600, 600);
            ctOpacity2++;
        }
        //Ending
        if(cFrames > 1055){
            sceneDone = true;
        }
    };

    var sceneGuard2 = function(){
        w2back(backX, 100);
        //Initial shaking
        if(cFrames <= 90){
            lvlY = 331;
            cutsceneY1 = 600;
            lvlX = -1127;
            tower2(lvlX, lvlY + random(0, 6), 400);
            you(285, 295+random(-3, 3), 30, currentSkin);
            uDirection = "none";
        }
        else if(cFrames > 120){
            uDirection = "right";
        }
        //Parkour Guard Rising Up
        if(cFrames > 90 && cFrames <= 430){
            uDirection = "right";
            you(285, 295, 30, currentSkin);
            tower2(lvlX, lvlY, 400);
            if(cFrames === 100){
                cutsceneX1 = -150;
            }
            if(cutsceneY1>=250 && cFrames > 120){
                cutsceneY1-=3;
            }
        }
        //The Text that shows up (The BLUE GUARD)
        if(cFrames > 230){
            bossDirect = "left";
            fill(0, 0, 200);
            textAlign(CENTER);
            textSize(22.5);
            text("The                     GUARD", cutsceneX1, 250+guardFloat/4);
            fill(0, 100, 0);
            text("EMERALD", cutsceneX1-20, 250+guardFloat/4);
            if(cutsceneX1 < 310 && cFrames <= 250){
                cutsceneX1+=30;
            }
            if(cutsceneX1 > -150 && cFrames > 370){
                cutsceneX1-=30;
            }
        }
        if(cFrames > 430){
            tower2(lvlX, lvlY, 400);
            you(285, 300, 30, currentSkin);
            if(lvlY <= 750){
                lvlY+=5;
            }
        }
        bossGuard(460, cutsceneY1+guardFloat, 70, bossDirect, 2);
        //Ending
        if(cFrames > 550){
            sceneDone = true;
        }
    };

    var sceneArea2 = function(){
        if(cFrames <= 400){
            w2back(backX, 100);
            if(ctOpacity < 255 && cFrames <= 150){
                ctOpacity+=2;
            }
            if(ctOpacity2 > 0 && cFrames <= 150){
                ctOpacity2-=2;
            }
            if(ctOpacity > 0 && cFrames >= 250){
                ctOpacity -= 2;
            }
            if(ctOpacity2 < 255 && cFrames >= 250){
                ctOpacity2 += 2;
            }
            ground(200, 400, 600, 200);
            boing(500, 354, 50, false);
            lava(550, 400, 120, 400);
            uDirection = "right";
            you(250, 360, 40, currentSkin);
            noStroke();
            fill(255, 255, 255, ctOpacity2);
            rect(0, 0, 600, 600);
            fill(0, 0, 0, ctOpacity);
            textSize(37);
            text("And So,\nDash had completed the\nsecond area....", 300, 150);
        }
        if(cFrames > 400 && cFrames <= 800){
            w3back(backX, 100);
            if(cFrames <= 550 && ctOpacity < 255){
                ctOpacity += 2;
            }
            if(cFrames <= 550 && ctOpacity2 > 0){
                ctOpacity2 -= 2;
            }
            if(cFrames > 650 && ctOpacity > 0){
                ctOpacity-=2;
            }
            if(cFrames > 650 && ctOpacity2 < 255){
                ctOpacity2+=2;
            }
            fill(0);
            rect(100, 300, 400, 500, 20);
            fill(30);
            noStroke();
            rect(100, 300, 400, 80, 10);
            rect(400, 430, 100, 130, 10);
            rect(400, 430, 180, 30, 10);
            rect(100, 360, 100, 70, 10);
            rect(230, 410, 60, 30, 10);
            rect(100, 460, 130, 100, 10);
            rect(200, 480, 130, 100, 10);
            rect(310, 410, 60, 40, 10);
            rect(350, 480, 60, 60, 10);
            rect(10, 480, 30, 30, 10);
            rect(50, 350, 30, 30, 10);
            rect(540, 380, 30, 30, 10);
            rect(560, 470, 30, 30, 10);
            rect(30, 400, 20, 20, 5);
            rect(70, 460, 20, 20, 5);
            rect(520, 340, 20, 20, 5);
            rect(510, 500, 20, 20, 5);
            bossEye(200, 330, 30, "left");
            bossEye(400, 330, 30, "right");
            fill(255, 255, 255, ctOpacity2);
            rect(0, 0, 600, 600);
            fill(0, 0, 0, ctOpacity);
            textSize(37);
            text("...Unlocking the next\npart of this Challenge", 300, 150);
        }
        if(cFrames > 800 && cFrames <= 1400){
            if(cFrames <= 1100 && ctOpacity < 510){
                ctOpacity += 2;
            }
            if(cFrames <= 1100 && ctOpacity2 > 0){
                ctOpacity2--;
            }
            if(cFrames > 1100 && ctOpacity > 0){
                ctOpacity -= 3;
            }
            if(cFrames > 1100 && ctOpacity2 < 255){
                ctOpacity2 ++;
            }
            w3back(backX, 100);
            ground(-10, 350, 620, 300);
            conveyorbelt(-30, 321, 200, "right");
            spike(460, 350, 6);
            you(275, 310, 40, currentSkin);
            fill(255, 255, 255, ctOpacity2);
            noStroke();
            rect(0, 0, 600, 600);
            fill(0, 0, 0, ctOpacity);
            textSize(37);
            text("Not many players have\ngotten to this point...", 300, 140);
            fill(0, 0, 0, ctOpacity-255);
            text("...and those who did\nhave since fallen", 300, 440);
        }
        if(cFrames > 1400){
            if(cFrames <= 1700 && ctOpacity < 255){
                ctOpacity ++;
            }
            if(cFrames <= 1700 && ctOpacity2 > 0){
                ctOpacity2 --;
            }
            w3back(backX, 100);
            fill(40);
            noStroke();
            rect(350, 240, 200, 100, 20);
            fill(60);
            rect(230, 320, 110, 30, 10);
            fill(30);
            rect(530, 200, 90, 20, 5);
            rect(530, 350, 40, 20, 5);
            ground(-10, 440, 370, 500);
            fill(255, 0, 0);
            rect(250, 400, 40, 40, 10);
            fill(255, 255, 255, ctOpacity2);
            rect(0, 0, 600, 600);
            fill(0, 0, 0, ctOpacity);
            textSize(37);
            text("Will Dash be able\nto finish the entire challenge?", 300, 180);
        }
        if(cFrames > 1900){
            sceneDone = true;
        }
    };
    //]

    // More art, in the same style [
    // (drawn by the original code with the player's checks taken out, or new)
    // the grid behind everything, as wide as the screen
    var gridBack = function(num, gx, op) {
        if (op === undefined) {
            op = 200;
        }
        P.background(255);
        noStroke();
        if (num === 4) {
            fill(5, 5, 5, op * 1.275);
        }
        else {
            fill(num === 3 ? 255 : num === 2 ? 55 : 30, num === 3 ? 155 : 255, num === 3 ? 0 : num === 2 ? 55 : 255, max0(20 + op - 200));
        }
        rect(-wide - 5, -5, 610 + wide * 2, 610);
        noFill();
        strokeWeight(num === 4 ? 4 : 2);
        if (num === 4) {
            stroke(random(180, 220), 0, 0, op);
        }
        else {
            stroke(num === 3 ? 255 : 0, num === 1 ? 200 : num === 2 ? 210 : 100, num === 1 ? 255 : 0, op);
        }
        var off = (gx / 25) % 64;
        for (var x = -Math.ceil((wide + 140) / 64) * 64 + off; x < 740 + wide; x += 64) {
            line(x + 70, 0, x - 70, 600);
        }
        for (var q = -8; q <= 12; q++) {
            var a = q * 64 - 30;
            var b = q * 80;
            line(-wide, a - (b - a) * wide / 600, 600 + wide, b + (b - a) * wide / 600);
        }
    };
    var max0 = function(v) {
        return Math.max(0, v);
    };
    var w1back = function(gx) {
        gridBack(1, gx);
    };
    var w2back = function(gx) {
        gridBack(2, gx);
    };
    var w3back = function(gx) {
        gridBack(3, gx);
    };
    var w4back = function(gx) {
        gridBack(4, gx);
    };
    var animatedBackground2 = function() {
        // (it stays still: the two sliding grids were hard to look at)
        P.background(255);
        stroke(0, 0, 0, 18);
        strokeWeight(1);
        for (var x = -Math.ceil(wide / 70) * 70; x <= 600 + wide; x += 70) {
            line(x, 0, x, 600);
        }
        for (var y = 0; y <= 600; y += 70) {
            line(-wide, y, 600 + wide, y);
        }
    };
    var areaXlogo = function(x, y, s) {
        textSize(s * 2);
        textAlign(CENTER, CENTER);
        if (random(0, 2) > 0.7) {
            fill(255, 255, 255, 200);
            P.text("X", x + random(-s/8, s/8), y + random(-s/8, s/8));
        }
        if (random(0, 2) > 0.7) {
            fill(0, 0, 255);
            P.text("X", x + random(-s/8, s/8), y + random(-s/8, s/8));
        }
        fill(random(180, 220), 0, 0);
        P.text("X", x, y);
        textAlign(LEFT, BASELINE);
    };

    var ground = function(x, y, w, h) {
        if (screen === "cutscene") {
            // (to the edges of a wide screen)
            if (x + w >= 600) {
                w += wide + 20;
            }
            if (x <= 0 && x > -40) {
                x -= wide + 20;
                w += wide + 20;
            }
        }
        noStroke();
        fill(150, 150, 150);
        rect(x, y, w, h, 20);
    };

    var spike = function(x, y, num) {
        var i;
        noStroke();
        fill(165, 165, 165);
        for (i = 0; i < num; i++) {
            triangle(x + 20*i, y, x + 20 + 20*i, y, x + 10 + 20*i, y - 20);
        }
    };

    // lava and poison: the same bubbles, going down forever
    var bubX = [1/3, 1/1.5, 1/2, 1/4, 1/1.5, 1/1.25, 1/3, 1/2];
    var bubY = [40, 120, 210, 300, 390, 470, 560, 640];
    var pool = function(x, y, w, h, main, side, dots) {
        noStroke();
        P.fill(main[0], main[1], main[2]);
        rect(x, y, w, h);
        P.fill(side[0], side[1], side[2]);
        rect(x, y, 15, h);
        rect(x + w - 15, y, 15, h);
        P.fill(dots[0], dots[1], dots[2]);
        for (var i = 0; i < 8; i++) {
            var b = y + 8 + (bubY[i] + frameCount * 0.7) % 700;
            if (b < y + h - 5) {
                ellipse(x + w * bubX[i], b, 10, 10);
            }
        }
    };
    var lava = function(x, y, w, h) {
        pool(x, y, w, h, [255, 0, 0], [200, 0, 0], [255, 150, 0]);
    };
    var poison = function(x, y, w, h) {
        pool(x, y, w, h, [200, 255, 200], [10, 100, 10], [0, 200, 0]);
    };
    var thorn = function(x, y) {
        noStroke();
        fill(70);
        triangle(x - 10, y, x + 30, y, x + 10, y - 20);
    };
    var trampoline = function(x, y, w, down) {
        noStroke();
        fill(75, 75, 75);
        rect(x - 30, y - 15, 10, 20, 5);
        rect(x + 60, y - 15, 10, 20, 5);
        fill(world === 4 && screen !== "cutscene" ? 255 : 0);
        rect(x - 30, y - (down ? 16 : 20), w - 20, 10, 5);
    };
    var checkpoint = function(x, y, got) {
        noStroke();
        fill(150, 150, 150);
        rect(x, y - 10, 50, 30, 15);
        rect(x + 20, y - 65, 10, 60, 5);
        if (got) {
            fill(0, 255, 0);
        }
        else {
            fill(255, 0, 0);
        }
        triangle(x - 20, y - 55, x + 20, y - 40, x + 20, y - 60);
        if (got && checkS < 1800) {
            noFill();
            stroke(0, 255, 0);
            strokeWeight(10);
            ellipse(x, y, checkS, checkS);
        }
    };
    var circles = [[20, -10, 15], [0, 60, 15], [60, 80, 15], [20, 150, 15], [120, 160, 15], [50, 220, 15], [30, 300, 15], [90, 310, 15], [0, 360, 15], [0, 0, 10], [100, 40, 10], [40, 100, 10], [50, 110, 10], [80, 170, 10], [120, 260, 10], [0, 200, 10], [70, 290, 10], [130, 350, 10]];
    var lvlEnder = function(x, y) {
        noStroke();
        for (var i = 0; i < circles.length; i++) {
            var c = circles[i];
            if (c[2] === 15) {
                fill(0, 150, 0, 150);
            }
            else {
                fill(0, 255, 0);
            }
            var cy = y - 300 + endCircleY + c[1];
            if (cy < y) {
                ellipse(x + c[0], cy, c[2], c[2]);
            }
        }
        fill(150, 150, 150);
        rect(x - 10, y + 5, 150, 600);
        stroke(0, lvlEndCol, 255);
        strokeWeight(20);
        line(x, y, x + 130, y);
    };
    var sign = function(x, y) {
        fill(130, 70, 0);
        noStroke();
        rect(x + 17, y - 30, 15, 30);
        fill(175, 90, 0);
        strokeWeight(5);
        stroke(130, 70, 0);
        rect(x, y - 50, 50, 30, 5);
        noStroke();
        fill(0);
        rect(x + 10, y - 40, 5, 5, 2);
        rect(x + 15, y - 35, 10, 5, 2);
        rect(x + 20, y - 40, 5, 10, 2);
        rect(x + 30, y - 40, 10, 5, 2);
    };
    var arrowSign = function(x, y, back) {
        noStroke();
        fill(world === 4 ? 110 : 50);
        rect(x + 55, y - 60, 10, 60);
        fill(200, 0, 0);
        if (!back) {
            rect(x, y - 70, 80, 20, 10);
            triangle(x + 60, y - 30, x + 60, y - 90, x + 120, y - 60);
        }
        else {
            rect(x + 35, y - 70, 80, 20, 10);
            triangle(x + 45, y - 30, x + 45, y - 90, x - 20, y - 60);
        }
        fill(0);
        textSize(20);
        textAlign(CENTER);
        P.text((world === 4 ? "X" : world) + "-" + (level - (world - 1) * 4), x + 55, y - 53);
    };
    // everything inside a glitch shakes, in red, white and blue
    var ghosts3 = [[255, 0, 0], [255, 255, 255], [0, 0, 255]];
    var glitchBox = function(x, y, w, h, r) {
        noStroke();
        for (var i = 0; i < 3; i++) {
            if (random(0, 1) > 0.4) {
                P.fill(ghosts3[i][0], ghosts3[i][1], ghosts3[i][2], 100);
                rect(x + random(-8, 8), y + random(-8, 8), w, h, r || 0);
            }
        }
    };
    var drawGlitch = function(x, w) {
        noStroke();
        fill(0, 255, 0, random(100, 150));
        rect(x, -2500, 10, 5000);
        rect(x + w - 10, -2500, 10, 5000);
        fill(0, 255, 0, 30);
        rect(x, -2500, w, 5000);
    };
    //]

    // Skins [
    // Swapped (they were other people's characters): Minecraft Block is now Dirt Block,
    // Pikachu is Party Dash, Sonic is Money Dash and Mario is Bubbly Dash
    var skinNames = ["Dash\nSkin", "Classic\nSkin", "Chef\nCostume", "Dirt\nBlock", "Sphere\nCostume", "Tower\nDash", "Boing\nCostume", "Endless\nCostume", "Warrior\nCostume", "Party\nDash", "Multi\nPlatform\nDash", "Dino\nDash", "Zapp\nCostume", "Money\nDash", "Bubbly\nDash", "Maze\nDash", "8-bit\nDash", "Ninja\nCostume", "Kineto\nCostume", "Digitsofpi\nCostume", "Champion\nDash"];
    var skinCost = [0, 1, 2, 2, 3, 0, 1, 2, 2, 3, 0, 1, 2, 3, 3, 0, 2, 2, 3, 3, 0];
    var you0 = you;
    you = function(x, y, s, skin) {
        var way = uDirection;
        var i;
        if (skin === 18) {
            // (the original was tiny, and up in his corner)
            pushMatrix();
            translate(x + s / 2, y + s / 2);
            if (way.indexOf("down") === 0) {
                uDirection = way.length > 4 ? way.slice(5) : "none";
            }
            you0(0, -s * 0.12, s * 2.4, 18);
            uDirection = way;
            popMatrix();
            return;
        }
        if (skin === 5 && way.indexOf("down") === 0) {
            uDirection = way.length > 4 ? way.slice(5) : "none";
        }
        if (skin === 4) {
            // Sphere Costume: a ball that rolls, with its stripes going round
            noStroke();
            fill(255, 0, 0);
            ellipse(x + s/2, y + s/2, s, s);
            noFill();
            stroke(160, 0, 0);
            strokeWeight(s/9);
            for (i = 0; i < 3; i++) {
                var r = (circRot % 360 + 360) % 360 + i * 120;
                arc(x + s/2, y + s/2, s * 0.62, s * 0.62, r, r + 65);
            }
            noStroke();
            fill(160, 0, 0);
            ellipse(x + s/2, y + s/2, s/7, s/7);
            fill(255, 255, 255, 200);
            ellipse(x + s/3.4, y + s/4, s/5, s/6);
        }
        else if (skin === 3) {
            // Dirt Block
            noStroke();
            fill(120, 78, 45);
            rect(x, y, s, s);
            fill(150, 104, 64);
            rect(x + s/8, y + s/2, s/8, s/8);
            rect(x + s/1.6, y + s/1.5, s/8, s/8);
            rect(x + s/2.6, y + s/1.25, s/8, s/8);
            fill(70, 175, 60);
            rect(x, y, s, s/3.5);
            for (i = 0; i < 4; i++) {
                rect(x + i * s/4, y + s/4, s/8, s/8);
            }
        }
        else if (skin === 12) {
            // Zapp Costume
            zBScene = way.indexOf("left") >= 0 ? 1 : 2;
            zapp(x, y + s/6, s);
        }
        else {
            you0(x, y, s, skin);
        }
        uDirection = way;
        noStroke();
        if (skin === 7) {
            // Endless Costume
            noFill();
            stroke(0, 120, 255);
            strokeWeight(s/9);
            ellipse(x + s/3.4, y - s/7, s/2.4, s/3.4);
            ellipse(x + s/1.42, y - s/7, s/2.4, s/3.4);
        }
        else if (skin === 8) {
            // Warrior Costume
            fill(140);
            rect(x - s/20, y - s/8, s * 1.1, s/3.6, s/12);
            rect(x + s/2.3, y - s/8, s/7, s/1.8);
            fill(200, 0, 0);
            rect(x + s/2.6, y - s/2.2, s/4.5, s/2.8, s/12);
        }
        else if (skin === 9) {
            // Party Dash
            var hats = [[255, 0, 255], [0, 200, 255], [255, 220, 0]];
            var h = hats[floor(frameCount / 15) % 3];
            fill(h[0], h[1], h[2]);
            triangle(x + s/6, y + s/20, x + s/1.2, y + s/20, x + s/2, y - s/1.4);
            stroke(0);
            strokeWeight(s/25);
            fill(255);
            ellipse(x + s/2, y - s/1.4, s/4, s/4);
            noStroke();
        }
        else if (skin === 10) {
            // Multi Platform Dash
            fill(130);
            rect(x - s/3, y - s/6, s/1.3, s/5, s/10);
            rect(x + s/2, y - s/2.6, s/1.3, s/5, s/10);
            rect(x + s/6, y - s/1.6, s/1.5, s/5, s/10);
        }
        else if (skin === 11) {
            // Dino Dash
            fill(40, 150, 70);
            rect(x, y - s/8, s, s/3.2, s/8);
            for (i = 0; i < 4; i++) {
                triangle(x + i * s/4, y - s/12, x + (i + 1) * s/4, y - s/12, x + (i + 0.5) * s/4, y - s/2.6);
            }
        }
        else if (skin === 13) {
            // Money Dash
            fill(30, 140, 60);
            rect(x + s/8, y - s/1.8, s/1.33, s/1.8, s/20);
            rect(x - s/10, y - s/10, s * 1.2, s/7, s/20);
            fill(255, 230, 0);
            textAlign(CENTER);
            textSize(s/2.2);
            P.text("$", x + s/2, y - s/7);
        }
        else if (skin === 14) {
            // Bubbly Dash
            fill(255, 90, 180);
            triangle(x + s/2, y - s/8, x + s/8, y - s/2.5, x + s/8, y + s/8);
            triangle(x + s/2, y - s/8, x + s/1.14, y - s/2.5, x + s/1.14, y + s/8);
            fill(255, 170, 220);
            ellipse(x + s/2, y - s/8, s/4, s/4);
            ellipse(x + s/8, y + s/1.7, s/5, s/7);
            ellipse(x + s/1.14, y + s/1.7, s/5, s/7);
        }
        else if (skin === 15) {
            // Maze Dash
            stroke(0, 255, 120);
            strokeWeight(s/14);
            line(x + s/10, y + s/20, x + s/10, y + s/1.1);
            line(x + s/10, y + s/20, x + s/1.4, y + s/20);
            line(x + s/1.1, y + s/20, x + s/1.1, y + s/1.1);
            line(x + s/3, y + s/1.08, x + s/1.1, y + s/1.08);
        }
        else if (skin === 17) {
            // Ninja Costume
            fill(25);
            rect(x, y, s, s/6, s/12);
            rect(x, y + s/2, s, s/2, s/6);
            fill(200, 0, 0);
            var tail = way.indexOf("left") >= 0 ? 1 : -1;
            rect(x, y + s/9, s, s/11);
            triangle(x + s/2 + tail * s/2, y + s/7, x + s/2 + tail * s/1.05, y, x + s/2 + tail * s/1.1, y + s/3.5);
        }
    };
    //]

    // Your progress [
    // (its own little save on this device: the modern save code knows nothing of it)
    var fresh = function() {
        return { v: 1, unlock: 1, vouchers: 0, skins: [0], skin: 0, seen: {}, won: false };
    };
    var save = fresh();
    var saveName = "";
    var load = function() {
        saveName = host.saveKey();
        save = fresh();
        try {
            var s = JSON.parse(window.localStorage.getItem(saveName) || "null");
            if (s && s.v === 1) {
                save.unlock = constrain(s.unlock | 0, 1, 17);
                save.vouchers = constrain(s.vouchers | 0, 0, 999);
                save.skins = Array.isArray(s.skins) ? s.skins.filter(function(n) {
                    return n >= 0 && n <= 20;
                }) : [0];
                save.skin = save.skins.indexOf(s.skin) >= 0 ? s.skin : 0;
                save.seen = s.seen && typeof s.seen === "object" ? s.seen : {};
                save.won = !!s.won;
            }
        } catch (e) {}
        // (/test: everything open, and nothing saved over your own)
        if (host.unlockAll && host.unlockAll()) {
            save.unlock = 17;
            save.vouchers = 999;
            save.skins = [];
            for (var i = 0; i <= 20; i++) {
                save.skins.push(i);
            }
        }
        currentSkin = save.skin;
    };
    var store = function() {
        if (host.unlockAll && host.unlockAll()) {
            return;
        }
        try {
            window.localStorage.setItem(saveName, JSON.stringify(save));
        } catch (e) {}
    };
    // the skins you get for beating an area
    var areaSkin = { 5: 4, 10: 8, 15: 12, 20: 16 };
    var owns = function(skin) {
        return areaSkin[skin] ? save.unlock > areaSkin[skin] : save.skins.indexOf(skin) >= 0 || skin === 0;
    };
    var lvlUnlock = function() {
        return save.unlock;
    };
    //]

    // Screens [
    var screen = "title";
    var basicFont = null;
    var clicked = false;
    var mouseX = 0, mouseY = 0;
    var area = 0; // which area the level select shows (0: the map)
    var clipIs = false;
    var scene = "intro";
    var G = null; // the level being played (see legacy-core.js)
    var last = { x: 0, y: 0 };
    var cam = { x: 0, y: 0, set: false };
    var menuIs = false, menuX = -600;
    var frames = 0; // since the screen opened
    var dMenuIs = false, dMenuY = -400;
    var ghosts = [];
    var note = { t: "", time: 0 };

    // The transition: the round red and black wipe
    var transitionIs = false, transitionY = -1100, tScreen = "", tDo = null;
    var go = function(to, first) {
        if (transitionIs) {
            return false;
        }
        transitionIs = true;
        transitionY = -1100;
        tScreen = to;
        tDo = first || null;
        host.sfx("sceneWipe", 0.7);
        return true;
    };
    var over = function(x, y, w, h) {
        return mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h && !transitionIs;
    };
    var press = function(x, y, w, h) {
        if (clicked && over(x, y, w, h)) {
            clicked = false;
            host.sfx("click");
            return true;
        }
        return false;
    };
    // text with an outline, for busy backgrounds
    var bigText = function(t, x, y, size, r, g, b, a) {
        textSize(size);
        textAlign(CENTER);
        P.fill(r, g, b, a === undefined ? 255 : a);
        text(t, x, y);
    };
    //]

    // Title [
    var tSizes = [100, 100, 100, 100, 100];
    var title = { x: 65, y: 150, s: 290, f: 0, op: 255, buttons: [750, 800, 800, 815, 815], groundY: 700, groundX: 80, dash: -100, vy: 0, on: false, time: 0, thing: -1, at: 700, open: false };
    var things = [
        [function(x) { lava(x, 390, 120, 400); }, 150, -11, 300],
        [function(x) { spike(x, 390, 4); }, 100, -10, 200],
        [function(x) { conveyorbelt(x, 361, 250, "right"); }, 110, -10, 330],
        [function(x) { trampoline(x, 390, 120); lava(x + 70, 390, 210, 400); }, 0, -17, 420],
        [function(x) { trampoline(x, 390, 120); spike(x + 70, 390, 9); }, 0, -17, 400],
        [function(x) { zBScene = 1; zapp(x, 335, 70); }, 110, -11, 260],
        [function(x) { boing(x, 345, 50, false); }, 90, -10.5, 220],
        [function(x) { poison(x, 390, 120, 400); }, 150, -11, 300],
        [function(x) { thorn(x, 390); }, 90, -10, 200],
        [function(x) { hyperbelt(x, 361, 250, "right"); }, 110, -10, 330]
    ];
    var titleTick = function() {
        var T = title;
        T.time++;
        T.f += 1.05;
        backX -= 1.25;
        if (T.f > 16 && T.s > 250) {
            T.s--;
            T.x++;
            T.y -= 2.5;
        }
        if (T.s <= 250) {
            T.op = max0(T.op - 2);
            T.buttons[0] = Math.max(510, T.buttons[0] - 5);
            for (var i = 1; i < 5; i++) {
                T.buttons[i] = Math.max(525, T.buttons[i] - 5);
            }
            T.groundY = Math.max(390, T.groundY - 3);
        }
        // the run
        var floorY = T.groundY - 35;
        T.vy += 0.45;
        T.dash = Math.min(floorY, T.dash + T.vy);
        T.on = T.dash >= floorY;
        if (T.on) {
            T.vy = 0;
            T.groundX = Math.max(-40 - wide, T.groundX - 3);
        }
        if (T.groundX <= -40) {
            if (T.thing < 0 || T.at < -(things[T.thing][3]) - wide) {
                T.thing = floor(random(0, lvlUnlock() > 12 ? 9.99 : 6.99));
                T.at = 640 + wide;
                T.jumped = false;
            }
            T.at -= 5;
            var th = things[T.thing];
            if (!T.jumped && T.at < 320 + (th[1] ? 30 : -20) && T.on) {
                T.vy = th[2];
                T.on = false;
                T.jumped = true;
                host.sfx(th[1] ? "jump" : "trampoline", 0.35);
            }
        }
    };
    var tButton = function(i, x, y, name, turn, act) {
        var on = dist(mouseX, mouseY, x, y) < 50 && !transitionIs;
        tSizes[i] += ((on ? 120 : 100) - tSizes[i]) * 0.25;
        var s = tSizes[i];
        if (on) {
            fill(0, 255, 0, 50);
        }
        else {
            fill(255, 255, 255, 50);
        }
        stroke(0);
        strokeWeight(6.5);
        ellipse(x, y, s, s);
        pushMatrix();
        translate(x, y);
        rotate((s - 100) * turn);
        fill(255, 0, 0);
        textSize(s / (name.length > 6 ? 5.8 : 3.8));
        textAlign(CENTER, CENTER);
        P.text(name, 0, 0);
        textAlign(LEFT, BASELINE);
        popMatrix();
        if (on && clicked) {
            clicked = false;
            host.sfx("click");
            act();
        }
    };
    var titleDraw = function() {
        var T = title;
        var part = floor(T.time / 600) % (lvlUnlock() > 12 ? 4 : 3);
        var inPart = T.time % 600;
        world = part + 1;
        gridBack(part + 1, backX, 200 * constrain(Math.min(inPart, 600 - inPart) / 100, 0, 1));
        fill(255, 255, 255, T.op);
        noStroke();
        rect(-wide - 5, -5, 610 + wide * 2, 610);

        // DASH, one letter at a time, and what's under it
        dashLogo(T.x, T.y, T.s, Math.min(T.f, 34));
        var word = "PARKOUR";
        noStroke();
        var dark = part === 3 ? 255 : 0;
        for (var i = 0; i < word.length; i++) {
            if (T.f > 35 + i * 5) {
                fill(dark);
                textSize(T.s / 5);
                textAlign(CENTER);
                P.text(word[i], T.x + T.s * 1.54 * i / (word.length - 1), T.y + T.s / 1.3);
            }
        }
        if (T.f > 75) {
            fill(dark);
            triangle(T.x - T.s/5 + 1/3, T.y + T.s/1.428, T.x - T.s/11.428, T.y + T.s/1.311, T.x - T.s/11.428, T.y + T.s/1.568);
            triangle(T.x + T.s*1.77, T.y + T.s/1.428, T.x + T.s*1.67, T.y + T.s/1.311, T.x + T.s*1.67, T.y + T.s/1.568);
        }

        uDirection = T.on ? "right" : T.vy < -3 ? "up-right" : "down-right";
        uFace = T.on ? "norm" : "open";
        if (T.thing >= 0) {
            ground(-wide - 40, T.groundY, 680 + wide * 2, 600);
            things[T.thing][0](T.at);
        }
        else {
            ground(T.groundX, T.groundY, 1000 + wide * 2, 600);
        }
        you(285, T.dash, 35, currentSkin);

        tButton(0, 300, T.buttons[0], "PLAY", 0, function() {
            go("select");
        });
        tButton(1, 430, T.buttons[1], "SHOP", 0.5, function() {
            go("shop");
        });
        tButton(2, 170, T.buttons[2], "CLIPS", -0.5, function() {
            go("clips");
        });
        tButton(4, 55, T.buttons[4], "LEAVE", -1, function() {
            leave();
        });
    };
    var openTitle = function() {
        title = { x: 65, y: 150, s: 290, f: 0, op: 255, buttons: [750, 800, 800, 815, 815], groundY: 700, groundX: 80, dash: -100, vy: 0, on: false, time: 0, thing: -1, at: 700 };
    };
    var leave = function() {
        store();
        host.leave();
    };
    //]

    // Level select [
    var bckButton = function(x, y, s, to) {
        var on = over(x - s/2, y - s/4, s, s/2);
        if (on) {
            s += 10;
        }
        strokeWeight(s/27);
        stroke(255, 100, 0);
        if (on) {
            fill(255, 100, 0, 30);
        }
        else {
            noFill();
        }
        rect(x - s/2, y - s/4, s, s/2);
        fill(255, 100, 0);
        textSize(s/4.3);
        textAlign(CENTER);
        P.text("TITLE", x, y + s/12);
        if (on && clicked) {
            clicked = false;
            host.sfx("click");
            go(to);
        }
    };
    // an area on the map: its background shows inside while the mouse is on it
    var worldSelectButton = function(x, y, num, s) {
        if (lvlUnlock() - 1 < (num - 1) * 4) {
            return;
        }
        if (over(x, y, s, s)) {
            gridBack(num, backX);
            fill(255, 255, 255, 220);
            noStroke();
            rect(-wide - 5, -5, x + wide + 5, 610);
            rect(x + s, -5, 610 + wide - x - s, 610);
            rect(x, -5, s, y + 5);
            rect(x, y + s, s, 610 - y - s);
            noFill();
            stroke(0);
            strokeWeight(7);
            rect(x, y, s, s, 50);
            fill(255);
            rect(330 + wide, 540, 300, 300, 20);
            fill(0);
            textSize(28);
            textAlign(LEFT);
            P.text("TO ENTER", 450 + wide, 583);
            fill(200, 0, 0);
            P.text("CLICK", 348 + wide, 583);
            if (clicked) {
                clicked = false;
                host.sfx("click");
                go("select", function() {
                    area = num;
                });
            }
        }
    };
    var lvlSelectButton = function(x, y, s, lvl) {
        var open = lvlUnlock() >= lvl;
        var on = open && dist(mouseX, mouseY, x, y) < s/2 && !transitionIs && !dMenuIs;
        noFill();
        if (on) {
            s += 5;
            fill(0, 255, 0, 30);
        }
        strokeWeight(10);
        if (open) {
            stroke(0, 200, 0);
        }
        else {
            stroke(200, 0, 0, 150);
        }
        ellipse(x, y, s, s);
        if (area === 4) {
            fill(open ? 0 : 200, 200, open ? 0 : 200);
        }
        else {
            fill(open ? 0 : 105, open ? 0 : 100, open ? 0 : 100);
        }
        textAlign(CENTER, CENTER);
        textSize(lvl % 4 ? s/2.5 : s/3.5);
        P.text(lvl % 4 ? lvl - (area - 1) * 4 + "" : "BOSS", x, y);
        textAlign(LEFT, BASELINE);
        if (on && clicked) {
            clicked = false;
            host.sfx("click");
            play(lvl);
        }
    };
    var slButton = function(x, y, s, name, act) {
        var on = over(x - 30, y, s + 60, s/2);
        noFill();
        if (on) {
            fill(255, 100, 0, 50);
            s += 10;
            x -= 5;
            y -= 3.3;
        }
        stroke(255, 100, 0);
        strokeWeight(s/25);
        rect(x - 30, y, s + 60, s/2);
        fill(255, 100, 0);
        textSize(s/4.3);
        textAlign(CENTER);
        P.text(name, x + s/2, y + s/3);
        if (on && clicked) {
            clicked = false;
            host.sfx("click");
            act();
        }
    };
    var areaColors = [null, [0, 100, 255], [0, 150, 0], [230, 100, 0], [200, 0, 0]];
    var areaWords = ["", "ONE", "TWO", "THREE"];
    var selectDraw = function() {
        var i;
        if (area === 0) {
            world = 1;
            P.background(255);
            worldSelectButton(40, 420, 3, 155);
            worldSelectButton(170, 100, 1, 155);
            worldSelectButton(220, 270, 4, 165);
            worldSelectButton(420, 300, 2, 155);
            boss1Logo(175, 220, 12);
            boss2Logo(450, 360, 12);
            boss3Logo(40, 510, 12);
            textAlign(LEFT);
            textSize(25);
            var spot = [null, [334, 150], [463, 250], [83, 370]];
            for (i = 1; i <= 3; i++) {
                var c = areaColors[i];
                fill(0);
                P.text("AREA", spot[i][0], spot[i][1]);
                fill(c[0], c[1], c[2]);
                P.text(areaWords[i], spot[i][0] + 6, spot[i][1] + 28);
                if (lvlUnlock() - 1 < (i - 1) * 4) {
                    lock(spot[i][0] + 90, spot[i][1] - 10, 26);
                }
            }
            if (lvlUnlock() >= 13) {
                fill(0);
                P.text("AREA", 268, 470);
                areaXlogo(302, 505, 22);
                parkMast(277, 340, 50, "straight");
            }
            fill(0);
            textSize(45);
            textAlign(CENTER);
            P.text("WORLD MAP", 445 + wide, 55);
            fill(255, 0, 0);
            noStroke();
            rect(310 + wide, 68, 300, 10, 5);
            bckButton(80 - wide, 50, 120, "title");
            return;
        }
        // one area
        world = area;
        var first = (area - 1) * 4;
        gridBack(area, backX * 1.5);
        noStroke();
        if (area === 1) {
            boss1Logo(-40, 670, 30);
            fill(150);
            rect(400, 490, 140, 40, 10);
            rect(500, 430, 70, 30, 10);
        }
        else if (area === 2) {
            boss2Logo(400, 510, 30);
            fill(150);
            rect(10, 400, 100, 50, 10);
            rect(40, 500, 130, 30, 10);
        }
        else if (area === 3) {
            boss3Logo(-100, 600, 40);
            fill(150);
            rect(50, 360, 140, 40, 10);
            rect(400, 490, 100, 35, 10);
            rect(530, 540, 200, 50, 10);
        }
        else {
            fill(150);
            rect(400, 490, 140, 40, 10);
            rect(500, 430, 70, 30, 10);
        }
        bossDirect = "straight";
        if (area === 4) {
            parkMast(400, 150 + pmFloat/2, 120, "straight");
        }
        else {
            bossGuard(470, 150 + guardFloat/2, 90, "straight", area);
        }
        lvlSelectButton(100, 280, 80, first + 1);
        lvlSelectButton(300, 230, 80, first + 2);
        lvlSelectButton(500, 280, 80, first + 3);
        lvlSelectButton(300, 390, 100, first + 4);
        if (area === 4) {
            fill(255);
        }
        else {
            fill(0);
        }
        textSize(50);
        textAlign(LEFT);
        P.text("A R E A -", 20 - wide, 65);
        if (area === 4) {
            areaXlogo(280 - wide, 48, 28);
        }
        else {
            var ac = areaColors[area];
            fill(ac[0], ac[1], ac[2]);
            textSize(57);
            P.text(area + "", 262 - wide, 67);
        }
        fill(255, 0, 0);
        noStroke();
        rect(-20 - wide, 85, 330, 10, 10);
        slButton(450 + wide, 30, 100, "WORLD MAP", function() {
            go("select", function() {
                area = 0;
            });
        });
        // what a Level Voucher is, once
        if (area === 1 && save.unlock === 2 && !save.seen.vouchers && !transitionIs && !dMenuIs) {
            dMenuIs = true;
            dMenuY = -400;
        }
        if (dMenuIs) {
            dropMenu(115, dMenuY, "Level Vouchers", "\n\n    This is a Level Voucher. You will\nearn a certain amount of these after\ncompleting every non-boss level for\nthe first time.\n    Use them at the SHOP to buy\nnew skins and costumes!");
            lvlVoucher(300, dMenuY + 120, 100);
            if (clicked && dMenuY > 50) {
                clicked = false;
                dMenuIs = false;
                save.seen.vouchers = 1;
                store();
            }
        }
    };
    var lock = function(x, y, s) {
        noStroke();
        fill(50);
        rect(x, y, s, s, s/5);
        stroke(50);
        strokeWeight(s/7);
        noFill();
        arc(x + s/2, y - s/8, s/1.7, s/1.7, 180, 360);
        line(x + s/5, y - s/8, x + s/5, y);
        line(x + s/1.27, y - s/8, x + s/1.27, y);
        fill(255);
        noStroke();
        ellipse(x + s/2, y + s/2.5, s/4, s/4);
        rect(x + s/2.3, y + s/2.5, s/7, s/2.5, s/20);
    };
    //]

    // Shop [
    var shopScroll = 0, shopTo = 0;
    var shopEnd = function() {
        return lvlUnlock() >= 13 ? 620 : save.unlock > 8 ? 460 : 420;
    };
    var shopBox = function(x, y, name, r, g, b, on) {
        var w = 80, h = 26.6;
        if (on) {
            x -= 5;
            y -= 2.5;
            w += 10;
            h += 4;
        }
        stroke(0);
        strokeWeight(3);
        fill(r, g, b, 200);
        rect(x, y, w, h, 12);
        fill(0);
        textSize(16);
        textAlign(CENTER);
        P.text(name, x + w/2, y + h/2 + 6);
    };
    var skinCard = function(x, y, skin) {
        if (y < 40 || y > 660) {
            return;
        }
        uDirection = "none";
        uFace = "norm";
        you(x, y, 50, skin);
        var bx = x - 15, by = y + 60;
        var on = over(bx, by, 80, 27) && mouseY > 130;
        if (owns(skin)) {
            if (currentSkin === skin) {
                shopBox(bx, by, "Equipped", 0, 100, 0, false);
            }
            else {
                shopBox(bx, by, "Equip", 0, on ? 200 : 255, 0, on);
                if (on && clicked) {
                    clicked = false;
                    currentSkin = save.skin = skin;
                    store();
                    host.sfx("equip");
                }
            }
        }
        else if (areaSkin[skin]) {
            shopBox(bx, by, "Locked", 150, 150, 150, false);
        }
        else {
            var can = save.vouchers >= skinCost[skin];
            shopBox(bx, by, "Buy - " + skinCost[skin], can ? 0 : 200, can ? 255 : 0, can ? 255 : 0, on && can);
            if (on && clicked) {
                clicked = false;
                if (can) {
                    save.vouchers -= skinCost[skin];
                    save.skins.push(skin);
                    store();
                    host.sfx("buy");
                }
                else {
                    host.sfx("denied");
                }
            }
        }
    };
    var shopDraw = function() {
        animatedBackground2();
        world = 1;
        var s = -shopScroll;
        fill(0);
        textAlign(LEFT);
        textSize(30);
        P.text("Default Skin", 10, 170 + s);
        skinCard(30, 200 + s, 0);
        uDirection = "none";
        uFace = "norm";
        you(325, 205 + s, 100, currentSkin);
        fill(0);
        textAlign(LEFT);
        textSize(30);
        P.text(skinNames[currentSkin], 450, 245 + s);
        for (var a = 0; a < 4; a++) {
            var y = 352 + a * 200 + s;
            var open = save.unlock > a * 4;
            if (y > 700 || y < -160) {
                continue;
            }
            if (!open) {
                fill(255, 255, 255, 50);
                noStroke();
                rect(-wide, y - 10, 600 + wide * 2, 170);
                lock(260, y + 45, 80);
                fill(255, 0, 0);
                textSize(30);
                textAlign(CENTER);
                P.text("Unlock at AREA " + (a < 3 ? a + 1 : "X"), 300, y + 158);
                continue;
            }
            fill(0);
            textAlign(LEFT);
            textSize(28);
            P.text("Area", 10, y);
            if (a < 3) {
                var c = areaColors[a + 1];
                fill(c[0], c[1], c[2]);
                P.text(["One", "Two", "Three"][a], 82, y);
            }
            else {
                areaXlogo(96, y - 8, 15);
            }
            for (var i = 1; i <= 5; i++) {
                skinCard(30 + (i - 1) * 118, y + 48, a * 5 + i);
            }
        }
        fill(255);
        stroke(0);
        strokeWeight(3);
        rect(-10 - wide, -10, 620 + wide * 2, 130);
        fill(0);
        textSize(50);
        textAlign(LEFT);
        P.text("SHOP", 10 - wide, 80);
        fill(255, 0, 0);
        noStroke();
        rect(-10 - wide, 90, 170, 10, 5);
        bckButton(500 + wide, 55, 120, "title");
        lvlVoucher(250, 50, 80);
        textAlign(LEFT);
        textSize(30);
        fill(0);
        P.text("x" + save.vouchers, 305, 68);
        if (shopEnd() - shopScroll > 20) {
            textSize(14);
            textAlign(CENTER);
            fill(0, 0, 0, 120);
            P.text("scroll for more", 300, 592);
        }
    };
    //]

    // Clips [
    var clipScroll = 0;
    var clips = [
        ["- Story Intro", "intro", 1, "01 - Dash & the Parkour Challenge"],
        ["- Area 1", "boss1", 4, "02 - Your First Boss Level..."],
        ["", "guard1", 5, "03 - The Blue Guard Appears !!"],
        ["", "area1", 5, "04 - Goodbye Area One !"],
        ["- Area 2", "boss2", 8, "05 - A Second Tower..."],
        ["", "guard2", 9, "06 - The Green Guard Appears !!"],
        ["", "area2", 9, "07 - Goodbye Area Two !"],
        ["- Area 3", "guard3", 13, "08 - The Red Guard Appears !!"],
        ["", "area3", 13, "09 - Goodbye Area Three ?"],
        ["- Area X", "master", 17, "10 - The Parkour Master"],
        ["", "end", 17, "11 - The Parkour Champion"]
    ];
    var clipEnd = function() {
        return lvlUnlock() > 12 ? 330 : lvlUnlock() > 8 ? 230 : 0;
    };
    var clipsDraw = function() {
        animatedBackground2();
        var y = 200 - clipScroll;
        for (var i = 0; i < clips.length; i++) {
            var c = clips[i];
            if (lvlUnlock() < c[2]) {
                break;
            }
            if (c[0]) {
                fill(255, 0, 0);
                textAlign(LEFT);
                textSize(25);
                P.text(c[0], 110, y);
                y += 16;
            }
            var on = over(140, y, 320, 30) && mouseY > 150;
            stroke(0, 100, 255);
            strokeWeight(3);
            if (on) {
                fill(0, 255, 255, 50);
            }
            else {
                fill(255, 255, 255, 150);
            }
            rect(on ? 135 : 140, y, on ? 330 : 320, 30);
            fill(0);
            textSize(18);
            textAlign(LEFT);
            P.text(c[3], 150, y + 21);
            if (on && clicked) {
                clicked = false;
                host.sfx("click");
                clipIs = true;
                showScene(c[1]);
            }
            y += clips[i + 1] && clips[i + 1][0] ? 72 : 42;
        }
        noStroke();
        fill(255, 255, 255, 230);
        rect(-wide - 5, -5, 610 + wide * 2, 155);
        fill(0);
        textSize(50);
        textAlign(CENTER);
        P.text("CLIPS", 300, 85);
        fill(0, 100, 255);
        textSize(20);
        P.text("Use the arrow keys or the mouse wheel to scroll", 300, 132);
        fill(255, 0, 0);
        noStroke();
        rect(210, 95, 180, 10, 5);
        bckButton(520 + wide, 50, 110, "title");
    };
    //]

    // Playing [
    var isBattle = function() {
        return !!(G && G.L.battle);
    };
    var bossScenes = { 4: "boss1", 8: "boss2" };
    var guardScenes = { 4: "guard1", 8: "guard2", 12: "guard3", 16: "master" };
    var endScenes = { 4: "area1", 8: "area2", 12: "area3", 16: "end" };
    var play = function(lvl, quiet) {
        if (transitionIs) {
            return;
        }
        // (the leader of a party takes everyone who's here along)
        if (!quiet) {
            host.startAll(lvl);
        }
        var before = bossScenes[lvl];
        if (before && lvlUnlock() === lvl && !save.seen[before]) {
            save.seen[before] = 1;
            store();
            showScene(before, function() {
                startLevel(lvl);
            });
            return;
        }
        go("level", function() {
            startLevel(lvl);
        });
    };
    var startLevel = function(lvl) {
        screen = "level";
        level = lvl;
        world = Math.ceil(lvl / 4);
        area = world;
        G = Core.start(lvl);
        menuIs = false;
        menuX = -600;
        cam.set = false;
        checkS = 0;
        endT = [0, 0];
        paid = false;
        last.x = G.p.x;
        last.y = G.p.y;
        glitchPatch.x = 1;
        glitchPatch.range = 0;
        G.L.all.forEach(function(e) {
            if (e.t === "glitch") {
                glitchPatch.x = e.x;
                glitchPatch.range = e.x + e.w;
            }
        });
    };
    var endT = [0, 0];
    var paid = false;

    // what the sounds of the engine's events are
    var eventSounds = { jump: "jump", trampoline: "trampoline", spike: "hurt", check: "checkpoint", zapp: "zap", end: "touchpoint", launch: "launcher", freeze: "freeze", ray: "bulletPop", dive: "diveSlam", bomb: "bombExplode", bossHit: "bossHit", bossDown: "bossDefeat", arena: "bossRumble" };
    var attackSounds = [null, "laserCharge", "diveCharge", "bombThrow", "icicleForm"];
    var levelEvents = function() {
        for (var i = 0; i < G.events.length; i++) {
            var e = G.events[i];
            if (eventSounds[e.t]) {
                host.sfx(eventSounds[e.t], e.t === "spike" ? 0.7 : 1);
            }
            if (e.t === "attack") {
                host.sfx(attackSounds[e.kind]);
            }
            if (e.t === "die") {
                host.sfx("death");
            }
            if (e.t === "fight") {
                // the guard shows himself the first time
                cam.set = false;
                var show = guardScenes[level];
                if (!save.seen[show]) {
                    save.seen[show] = 1;
                    store();
                    showScene(show, function() {
                        if (level === 4) {
                            dMenuIs = true;
                            dMenuY = -400;
                        }
                    });
                }
            }
            if (e.t === "won") {
                levelWon();
            }
        }
        G.events.length = 0;
    };
    // vouchers and the next level, the first time
    var pay = function() {
        if (paid) {
            return;
        }
        paid = true;
        host.finished(level, world);
        if (level === lvlUnlock()) {
            save.vouchers += Core.vouchers[level];
            save.unlock++;
            if (level === 16) {
                save.won = true;
            }
            store();
        }
        if (level === 16) {
            host.reward();
        }
    };
    var levelWon = function() {
        var next = endScenes[level];
        pay();
        if (next && !save.seen[next]) {
            save.seen[next] = 1;
            store();
            showScene(next, function() {
                area = 0;
            }, "select");
            return;
        }
        go("select");
    };

    var levelTick = function() {
        if (menuIs || dMenuIs || transitionIs && tScreen !== "level" && !G.end) {
            return;
        }
        last.x = G.p.x;
        last.y = G.p.y;
        last.boss = G.fight ? { x: G.fight.x, y: G.fight.y } : null;
        var A = adminOn();
        G.adm = A;
        if (A) {
            for (var t in A) {
                if (A[t] === true) {
                    G.admUsed = true;
                }
            }
        }
        // (freecam and spectating move the view, not him)
        var still = A && (A.freecam || watching);
        Core.step(G, { l: !still && host.key("left"), r: !still && host.key("right"), u: !still && host.key("up"), d: !still && host.key("down") });
        if (A && A.rainbow && !G.p.ko) {
            trail.push({ x: G.p.x, y: G.p.y, h: G.frames * 7 % 360 });
        }
        if (trail.length > (A && A.rainbow ? 30 : 0)) {
            trail.splice(0, A && A.rainbow ? trail.length - 30 : trail.length);
        }
        if (Math.abs(G.p.x - last.x) > 200 || Math.abs(G.p.y - last.y) > 200) {
            last.x = G.p.x;
            last.y = G.p.y;
        }
        backX -= G.p.vx || 0;
        if (G.check) {
            checkS += 50;
        }
        if (G.end) {
            if (G.end > 40) {
                endT[0] = Math.min(40, endT[0] + 5);
                pay();
            }
            if (G.end > 80) {
                endT[1] = Math.min(40, endT[1] + 5);
            }
        }
        levelEvents();
    };

    // where the camera is: it follows him both ways now, and never lets him off the screen
    var moveCam = function(x, y, f) {
        var tx = x + 15;
        var ty = 0;
        if (isBattle()) {
            tx = 300;
        }
        else if (G.L.tower) {
            ty = y - 330;
        }
        else {
            ty = Math.min(0, y - 170);
        }
        if (!cam.set) {
            cam.x = tx;
            cam.y = G.p.time > 90 && G.L.tower ? (G.check ? G.L.checkY : G.L.startY + 300) - 360 : ty;
            cam.set = true;
        }
        var k = 1 - Math.pow(0.88, f);
        if (G.end >= 190) {
            return;
        }
        cam.x += (tx - cam.x) * k;
        cam.y += (ty - cam.y) * (1 - Math.pow(0.9, f));
        cam.x = constrain(cam.x, tx - 170, tx + 170);
        if (G.L.tower || y < 60) {
            cam.y = constrain(cam.y, y - 500, y - 60);
        }
    };

    var isGlitchy = { lava: true, poison: true, belt: true, hyper: true, trampoline: true, zapp: true, boing: true, sign: true, spike: true };
    var drawEntity = function(e, m, say) {
        var x = e.x, y = e.y;
        var shake = isGlitchy[e.t] && x >= glitchPatch.x && x <= glitchPatch.range;
        if (e.t === "ground") {
            ground(x, y, e.w, e.h);
        }
        else if (e.t === "back") {
            noStroke();
            fill(100);
            rect(x, y, e.w, e.h);
        }
        else if (e.t === "lava" || e.t === "poison") {
            if (shake) {
                glitchBox(x, y, e.w, e.h);
            }
            if (e.t === "lava") {
                lava(x, y, e.w, Math.min(e.h, 600));
            }
            else {
                poison(x, y, e.w, Math.min(e.h, 600));
            }
        }
        else if (e.t === "spike") {
            spike(x, y, e.num);
            if (shake) {
                glitchBox(x, y - 14, e.w, 14);
            }
        }
        else if (e.t === "thorn") {
            thorn(x + m.x * e.scale, y);
        }
        else if (e.t === "trampoline") {
            trampoline(x, y, e.w);
        }
        else if (e.t === "belt") {
            conveyorbelt(x, y, e.w, e.way);
        }
        else if (e.t === "hyper") {
            hyperbelt(x, y, e.w, e.way);
        }
        else if (e.t === "zapp") {
            zBScene = m.way < 0 ? 1 : 2;
            zLScene = floor(frameCount / 20) % 2 + 1;
            var zx = x + m.x * (e.scale || 1);
            if (shake) {
                glitchBox(zx, y, e.s, e.s / 1.5, e.s / 3);
            }
            zapp(zx, y, e.s);
        }
        else if (e.t === "boing") {
            if (!m.gone) {
                boing(x + m.x, y + m.y, e.s, m.jump);
            }
        }
        else if (e.t === "sign") {
            sign(x, y);
            if (say && G.p.x + 30 > x - 10 && G.p.x < x + 60 && Math.abs(G.p.y + 30 - y) < 90) {
                return e.say;
            }
        }
        else if (e.t === "arrow") {
            arrowSign(x, y, G && G.L.back);
        }
        else if (e.t === "check") {
            checkpoint(x, y, G && G.check);
        }
        else if (e.t === "end") {
            lvlEnder(x, y);
        }
        else if (e.t === "launcher") {
            launcher(x, y, e.s);
        }
        return null;
    };
    // a tower, for its cutscenes
    var towers = {};
    var tower = function(num, x, y, s) {
        if (s !== 400) {
            (num === 1 ? boss1Logo : boss2Logo)(x, y, s);
            return;
        }
        var L = towers[num] || (towers[num] = Core.load(num * 4, false));
        pushMatrix();
        translate(x - 100, y - (num === 1 ? 370 : 380));
        for (var i = 0; i < L.all.length; i++) {
            var e = L.all[i];
            var ex = e.x + x - 100, ey = e.y + y - 370;
            if (ex < 700 && ex + (e.w || 100) > -100 && ey < 700 && ey + (e.h || 100) > -300 && e.t !== "check") {
                drawEntity(e, { x: 0, y: 0, way: 1 });
            }
        }
        popMatrix();
    };
    var tower1 = function(x, y, s) {
        tower(1, x, y, s);
    };
    var tower2 = function(x, y, s) {
        tower(2, x, y, s);
    };

    // the edge of the screen, for zaps, ice and dying
    var border = function(r, g, b) {
        stroke(r, g, b);
        strokeWeight(30);
        noFill();
        rect(-wide, 0, 600 + wide * 2, 600, 30);
    };

    var bossNames = ["", "DIAMOND", "EMERALD", "RUBY"];
    var fightDraw = function(a) {
        var F = G.fight;
        var b = last.boss || F;
        var x = b.x + (F.x - b.x) * a;
        var y = b.y + (F.y - b.y) * a;
        var i;
        var kind = F.order[F.at];
        bossCycle = F.cycle === "end" ? "vulnerable" : F.cycle;
        bossDirect = F.dir;
        attackNum = 1;
        attack = [0, 0, 0, 0];
        if (F.cycle === "attacking") {
            attack[kind - 1] = 1;
        }
        countFrames = F.time;
        youX = G.p.x;
        diveX = F.aimX || 0;
        bPlacement = F.way < 0 ? 5 : 1;
        bX = x;
        bY = y;
        if (F.cycle === "attacking") {
            if (kind === 2 && F.time < 180) {
                stroke(0);
                if (world === 4) {
                    stroke(255);
                }
                strokeWeight(5);
                line(x + 30, y, G.p.x + 15, G.p.y + 15);
                strokeWeight(15);
                for (i = 0; i < 4; i++) {
                    stroke(255, random(0, 255), random(0, 255), F.time * 1.41);
                    point(random(x - 10, x + 80), random(y - 40, y + 40));
                }
            }
            if (kind === 1 || kind === 4) {
                for (i = 0; i < Core.shots.length; i++) {
                    var sx = Core.shotAt(F, i);
                    if (F.gone[i] || !Core.shotShows(F, sx)) {
                        continue;
                    }
                    var sy = 290 + Core.shots[i][1];
                    if (kind === 1) {
                        strokeWeight(1);
                        stroke(0, 255, random(0, 255));
                        fill(0, 255, blCol);
                        rect(sx, sy, 30, 15, 10);
                    }
                    else if (F.way < 0) {
                        bIcicle(sx + 10, sy + 7, 1e9, 5);
                    }
                    else {
                        bIcicle(sx + 20, sy + 7, -1e9, 1);
                    }
                }
            }
            for (i = 0; i < F.bombs.length; i++) {
                var B = F.bombs[i];
                if (B.y < 330) {
                    fill(world === 4 ? 90 : 0);
                    noStroke();
                    ellipse(B.x, B.y, 25, 25);
                    noFill();
                    stroke(255, 150, 0);
                    strokeWeight(6);
                    arc(B.x, B.y, 32, 32, frameCount * 9 % 360, frameCount * 9 % 360 + 40);
                }
                else if (B.size <= 100) {
                    noStroke();
                    fill(255, 0, 0);
                    ellipse(B.x, B.y, B.size, B.size);
                }
            }
        }
        if (bossIsMaster()) {
            parkMast(x, y + guardFloat/3, 70, F.dir);
        }
        else {
            bossGuard(x, y + guardFloat/3, 70, F.dir, world);
        }
        bossCycle = "moving";
        attack = [0, 0, 0, 0];
    };
    var bossIsMaster = function() {
        return world === 4;
    };
    // his lives, bottom left
    var bossHud = function() {
        var F = G.fight;
        var x = 40 - wide;
        var c = [null, [0, 100, 255], [0, 150, 0], [200, 50, 0], [150, 0, 255]][world];
        for (var i = 0; i < 3; i++) {
            stroke(world === 4 ? 255 : 0);
            strokeWeight(4);
            if (F.life > i) {
                fill(c[0], c[1], c[2]);
            }
            else {
                noFill();
            }
            ellipse(x + i * 45, 570, 30, 30);
            stroke(255);
            noFill();
            arc(x + 3 + i * 45, 567, 5, 7, 270, 360);
        }
        textAlign(LEFT);
        textSize(24);
        fill(world === 4 ? 255 : 0);
        var name = bossIsMaster() ? "PARKOUR" : bossNames[world];
        P.text("The", x - 18, 515);
        P.text(bossIsMaster() ? "MASTER" : "GUARD", x + 32, 540);
        fill(c[0], c[1], c[2]);
        P.text(name, x + 32, 515);
    };

    // other players in this level (your party)
    var ghostsDraw = function() {
        for (var i = 0; i < ghosts.length; i++) {
            var g = ghosts[i];
            if (g.level !== level || !!g.battle !== isBattle() || g.ko) {
                continue;
            }
            uDirection = g.dir || "none";
            uFace = g.face || "norm";
            you(g.x, g.y, 30, g.skin || 0);
            textAlign(CENTER);
            textSize(14);
            fill(g.color[0], g.color[1], g.color[2]);
            P.text(g.name, g.x + 15, g.y - 28);
        }
    };

    var levelDraw = function(a) {
        var p = G.p;
        var x = last.x + (p.x - last.x) * a;
        var y = last.y + (p.y - last.y) * a;
        var i;
        var A = adminOn();
        var seen = A && watching ? watched() : null;
        var zoom = A && A.freecam ? 0.6 : 1;
        if (zoom < 1) {
            var far = 12 * host.dt();
            cam.x += ((host.key("right") ? 1 : 0) - (host.key("left") ? 1 : 0)) * far;
            cam.y += ((host.key("down") ? 1 : 0) - (host.key("up") ? 1 : 0)) * far;
        }
        else if (seen) {
            moveCam(seen.x, seen.y, host.dt());
        }
        else {
            moveCam(x, y, host.dt());
        }
        gridBack(world, backX);
        var say = null;
        var dark = world === 4;

        pushMatrix();
        if (G.toFight) {
            translate(0, random(-3, 3));
        }
        if (zoom < 1) {
            translate(300, 300);
            P.scale(zoom);
            translate(-300, -300);
        }
        translate(300 - cam.x, -cam.y);
        var x1 = cam.x - (300 + wide) / zoom - 60, x2 = cam.x + (300 + wide) / zoom + 60;
        for (i = 0; i < G.L.all.length; i++) {
            var e = G.L.all[i];
            var m = e.m === undefined ? null : G.moving[e.m];
            if (m && m.off) {
                continue;
            }
            var ex = e.x + (e.t === "thorn" || e.t === "zapp" ? m.x * (e.scale || 1) : e.t === "boing" ? m.x : 0);
            if (ex > x2 || ex + (e.w || 160) < x1 || e.y > cam.y + (zoom < 1 ? 1000 : 700) || e.t === "glitch" || e.t === "wall" || e.t === "arena") {
                continue;
            }
            say = drawEntity(e, m, true) || say;
        }
        for (i = 0; i < G.L.all.length; i++) {
            e = G.L.all[i];
            if (e.t === "glitch") {
                drawGlitch(e.x, e.w);
            }
            else if (e.t === "wall" && G.moving[e.m].on) {
                drawGlitch(e.x, Math.max(20, G.moving[e.m].w));
            }
        }
        if (G.fight) {
            fightDraw(a);
        }
        ghostsDraw();
        var view = debug.view;

        admWorld();
        // YOU (gone the moment you die)
        if (!p.ko) {
            if (p.para || p.frozen) {
                noStroke();
                fill(p.para ? 255 : 0, random(100, p.para ? 255 : 200), p.para ? 0 : 255);
                rect(x - 5, y - 5, 40, 40, 10);
            }
            if (p.glitch) {
                glitchBox(x, y, 30, 30, 3);
            }
            uDirection = p.dir;
            uFace = p.face;
            circRot = p.roll;
            you(x, y, 30, currentSkin);
            // the cool particle intro
            if (p.time > 0) {
                strokeWeight(15);
                noFill();
                for (i = 0; i < 4; i++) {
                    P.stroke(0, random(0, 255), random(0, 255), p.time * 5);
                    point(random(x - 30, x + 60), random(y - 30, y + 60));
                }
            }
        }
        if (view) {
            // only the hitboxes, on white
            pushMatrix();
            resetBoxes();
            popMatrix();
        }
        if (debug.boxes || view) {
            drawBoxes(x, y);
        }
        popMatrix();

        // Signs
        if (say && !p.ko && !G.over) {
            textSize(20);
            textAlign(CENTER);
            fill(dark ? 255 : 0);
            P.text(say, 300, 100);
        }
        if (p.launch && p.launch.go) {
            border(0, random(100, 255), 0);
        }
        if (p.para) {
            border(255, random(100, 255), 0);
            fill(dark ? 250 : 0, dark ? 250 : 0, 0);
            textAlign(CENTER);
            textSize(30);
            P.text("! PARALYZED !\nyou can't move", 300, 200);
            textSize(25);
            P.text(round(p.para / 60) + " seconds", 300, 160);
        }
        if (p.frozen) {
            border(0, random(100, 200), 255);
            fill(0, dark ? 200 : 0, 255);
            textSize(30);
            textAlign(CENTER);
            P.text("! FROZEN !\nyou can't move", 300, 200);
        }

        // Finishing
        if (G.end > 1) {
            // (to the left of him, level with the teleporter he left from)
            var tx = Math.max(250 - wide, 300 - cam.x + x - 40);
            var ty = constrain(G.L.endY - 45 - cam.y, 130, 450);
            textAlign(RIGHT);
            fill(dark ? 255 : 0);
            if (endT[0]) {
                textSize(endT[0]);
                P.text("LEVEL " + (dark ? "X" : world) + " - " + (level - (world - 1) * 4), tx, ty - 30);
            }
            if (endT[1]) {
                fill(255, 100, 0);
                textSize(endT[1]);
                P.text("COMPLETE!", tx, ty + 20);
            }
            textAlign(CENTER);
        }
        if (G.fight && G.fight.cycle === "end" && G.fight.time > 180) {
            var c = areaColors[world];
            fill(c[0], c[1], c[2]);
            textAlign(CENTER);
            textSize(Math.min(50, (G.fight.time - 180) * 2 + 1));
            P.text("AREA " + (dark ? "X" : world), 300, 150);
            if (G.fight.time > 210) {
                fill(255, 150, 0);
                textSize(Math.min(50, (G.fight.time - 210) * 2 + 1));
                P.text("complete!", 300, 200);
            }
        }

        // Dying
        if (p.ko && !G.over) {
            textAlign(CENTER);
            fill(dark ? 0 : 255, dark ? 255 : 0, 0);
            textSize(70);
            P.text("You Died !", 300, 150);
            textSize(20);
            fill(dark ? 255 : 0);
            P.text(host.touch() ? "- tap to respawn -" : "- click to respawn -", 300, 180);
            border(0, 0, 0);
            if (clicked && !menuIs) {
                clicked = false;
                respawn();
            }
        }
        if (G.over) {
            textAlign(CENTER);
            fill(dark ? 0 : 200, dark ? 200 : 0, dark ? 200 : 0);
            textSize(100);
            P.text("GAME", 300, 120);
            P.text("OVER", 300, 210);
            textSize(35);
            P.text(host.touch() ? "tap to go back" : "click to go back", 300, 260);
            border(0, 0, 0);
            if (clicked) {
                clicked = false;
                go("select");
            }
        }
        if (G.fight) {
            bossHud();
        }
        if (!G.over) {
            hudDraw();
        }
        if (dMenuIs) {
            dropMenu(115, dMenuY, "BOSS TIPS", "    To defeat a boss, you must first\ndodge its attacks and movements.\nWithin time, it will get tired and\nbecome transparent. Then,\nrun into him to deplete his lives.\nDo this three times to defeat him.");
            if (clicked && dMenuY > 50) {
                clicked = false;
                dMenuIs = false;
            }
        }
        debugInfo();
        admClick(zoom);
        admLine();
        menuDraw();
    };

    // Admin tools (the game's makers, as in the new game) [
    var trail = [];
    var beams = [];
    var watching = false;
    var adminOn = function() {
        var h = host.admin && host.admin();
        return h ? h.on : null;
    };
    // someone from your party in the same level
    var watched = function() {
        for (var i = 0; i < ghosts.length; i++) {
            if (ghosts[i].level === level && ghosts[i].battle === isBattle()) {
                return ghosts[i];
            }
        }
        return null;
    };
    var admToggle = function(key) {
        var h = host.admin && host.admin();
        if (!h || screen !== "level") {
            return;
        }
        if (key === "spectate") {
            watching = !watching;
            return;
        }
        h.toggle(key);
        if (key === "freecam" && G) {
            cam.set = false;
        }
    };
    var admWorld = function() {
        if (!adminOn()) {
            return;
        }
        var i;
        noStroke();
        for (i = 0; i < trail.length; i++) {
            var t = trail[i];
            P.colorMode(P.HSB, 360, 100, 100, 100);
            P.fill(t.h, 90, 100, i * 2);
            P.colorMode(P.RGB, 255, 255, 255, 255);
            rect(t.x, t.y, Core.SIZE, Core.SIZE);
        }
        for (i = beams.length - 1; i >= 0; i--) {
            var b = beams[i];
            b.t += host.dt();
            var w = Math.max(0, 60 - b.t * 3);
            fill(255, 0, 0, 180);
            rect(b.x - w / 2, b.y - 900, w, 900);
            fill(255, 200, 0, 200);
            rect(b.x - w, b.y - 8, w * 2, 16);
            if (w <= 0) {
                beams.splice(i, 1);
            }
        }
    };
    // click to teleport, or to call a strike
    var admClick = function(zoom) {
        var A = adminOn();
        if (!A || !clicked || menuIs || dMenuIs || G.over || !(A.teleport || A.strike) || mouseY < 100 && mouseX < 170) {
            return;
        }
        var x = (mouseX - 300) / zoom + cam.x;
        var y = (mouseY - 300) / zoom + 300 + cam.y;
        G.admUsed = true;
        if (A.strike) {
            Core.strike(G, x, y);
            beams.push({ x: x, y: y, t: 0 });
        }
        else if (!G.p.ko && !G.won) {
            G.p.x = last.x = x - Core.SIZE / 2;
            G.p.y = last.y = y - Core.SIZE / 2;
            G.p.vy = 0;
        }
    };
    var admLine = function() {
        var h = host.admin && host.admin();
        if (!h) {
            return;
        }
        var on = [];
        for (var i = 0; i < h.list.length; i++) {
            if (h.list[i][0] === "spectate" ? watching : h.on[h.list[i][0]]) {
                on.push(h.list[i][1]);
            }
        }
        if (!on.length) {
            return;
        }
        fill(200, 0, 0);
        textSize(14);
        textAlign(CENTER);
        P.text("ADMIN: " + on.join(", ") + (watching && !watched() ? " (nobody else is in this level)" : ""), 300, 590);
    };
    // the switches, down both sides of the pause menu
    var admMenu = function(x) {
        var h = host.admin && host.admin();
        if (!h) {
            return;
        }
        for (var i = 0; i < h.list.length; i++) {
            var key = h.list[i][0];
            var bx = x + (i < 6 ? 36 : 409), by = 135 + i % 6 * 42;
            var on = key === "spectate" ? watching : h.on[key];
            stroke(200, 0, 0);
            strokeWeight(3);
            fill(on ? 255 : 245, on ? 60 : 245, on ? 60 : 245);
            rect(bx, by, 155, 34, 12);
            fill(on ? 255 : 0);
            textSize(14);
            textAlign(CENTER);
            P.text(h.list[i][2] + "   " + h.list[i][1], bx + 77, by + 22);
            if (clicked && menuIs && over(bx, by, 155, 34)) {
                clicked = false;
                admToggle(key);
            }
        }
    };
    //]

    // Developer keybinds: H hitboxes, X only hitboxes, Y what's going on [
    var debug = { info: false, boxes: false, view: false };
    var resetBoxes = function() {
        noStroke();
        fill(255);
        rect(cam.x - 310 - wide, cam.y - 10, 620 + wide * 2, 620);
    };
    var box = function(c, x, y, w, h) {
        stroke(c[0], c[1], c[2]);
        strokeWeight(2);
        fill(c[0], c[1], c[2], 70);
        rect(x, y, w, h);
    };
    var drawBoxes = function(x, y) {
        var i;
        var top = cam.y - 50, tall = 700;
        for (i = 0; i < G.L.solids.length; i++) {
            var s = G.L.solids[i];
            box([70, 74, 86], s.x, s.y, s.w, s.h);
        }
        for (i = 0; i < G.L.all.length; i++) {
            var e = G.L.all[i];
            var m = e.m === undefined ? null : G.moving[e.m];
            if (e.t === "lava" || e.t === "poison") {
                box(e.t === "lava" ? [255, 110, 0] : [150, 60, 210], e.x, e.y, e.w, Math.min(e.h, 700));
            }
            else if (e.t === "spike") {
                box([225, 0, 0], e.x + 3, e.y - 19, e.w - 6, 20);
            }
            else if (e.t === "trampoline") {
                box([30, 190, 80], e.x - 30, e.y - 20, e.w - 20, 20);
            }
            else if (e.t === "check") {
                box([140, 220, 0], e.x, e.y - 70, 50, 70);
            }
            else if (e.t === "end") {
                box([255, 175, 0], e.x - 11, e.y - 1, 142, 13);
            }
            else if (e.t === "launcher") {
                box([255, 70, 200], e.x, e.y, e.s, e.s / 6 + 4);
            }
            else if (e.t === "arena") {
                box([0, 110, 255], e.x, e.y - 5, e.w, 10);
            }
            else if (e.t === "glitch") {
                box([255, 0, 110], e.x + 15, top, e.w - 30, tall);
            }
            else if (e.t === "zapp") {
                box([255, 195, 0], e.x + m.x * (e.scale || 1) + 4, e.y, e.s - 8, e.s * 0.85);
            }
            else if (e.t === "thorn") {
                box([120, 0, 0], e.x + m.x * e.scale - 7, e.y - 18, 34, 18);
            }
            else if (e.t === "wall" && m.on) {
                box([255, 0, 110], e.x, top, m.w, tall);
            }
            else if (e.t === "boing" && !m.gone) {
                box([0, 34, 128], e.x + m.x - e.s * 0.2, e.y + m.y - e.s * 0.3, e.s * 0.4, e.s * 0.3 + e.s / 1.05);
            }
        }
        var F = G.fight;
        if (F) {
            box([200, 0, 255], F.x, F.y, 60, 50);
            var kind = F.order[F.at];
            if (F.cycle === "attacking" && (kind === 1 || kind === 4)) {
                for (i = 0; i < Core.shots.length; i++) {
                    var sx = Core.shotAt(F, i);
                    if (!F.gone[i] && Core.shotShows(F, sx)) {
                        box([255, 0, 110], sx, 290 + Core.shots[i][1], 30, 15);
                    }
                }
            }
            for (i = 0; i < F.bombs.length; i++) {
                var B = F.bombs[i];
                if (B.y >= 330 && B.size <= 100) {
                    box([255, 0, 110], B.x - B.size / 2, B.y - B.size / 2, B.size, B.size);
                }
            }
        }
        box([0, 200, 60], x, y, 30, 30);
    };
    var debugInfo = function() {
        if (!debug.info) {
            return;
        }
        var p = G.p;
        var lines = [
            "Health: " + round(p.health * 100) / 100,
            "Lives: " + G.lives,
            "Pos: " + round(p.x) + ", " + round(p.y),
            "Vel: " + round((p.vx || 0) * 100) / 100 + ", " + round(p.vy * 100) / 100,
            "Grounded: " + !!p.on,
            "Paralyzed: " + !!p.para,
            "Cam: " + round(cam.x) + ", " + round(cam.y),
            "FPS: " + round(P.__frameRate || 0),
            "Level: " + level + "  World: " + world,
            "Checkpoint: " + !!G.check,
            "Skin: " + currentSkin,
            "DT: " + round(host.dt() * 100) / 100
        ];
        if (G.fight) {
            lines.push("Boss: " + G.fight.cycle + ", lives " + G.fight.life);
        }
        noStroke();
        fill(255, 255, 255, 210);
        rect(8 - wide, 8, 190, 12 + lines.length * 16, 8);
        fill(0);
        textSize(13);
        textAlign(LEFT);
        for (var i = 0; i < lines.length; i++) {
            P.text(lines[i], 16 - wide, 28 + i * 16);
        }
        textAlign(CENTER);
    };
    //]
    var respawn = function() {
        Core.respawn(G);
        last.x = G.p.x;
        last.y = G.p.y;
        cam.set = false;
        host.sfx("teleportIn", 0.6);
    };

    // the health bar, and Q for Menu
    var hudDraw = function() {
        var x = 440 + wide;
        var h = G.p.health;
        if (over(x + 20, 55, 110, 25) && clicked && !dMenuIs) {
            clicked = false;
            menuIs = true;
        }
        stroke(0);
        strokeWeight(3);
        fill(255);
        rect(x + 20, 55, 110, 25, 10);
        fill(0);
        noStroke();
        rect(x - 4, 12, 158, 36, 15);
        fill(255, 0, 0);
        rect(x, 15, 150, 30, 10);
        if (h > 0) {
            fill(0, 255, 0);
            rect(x, 15, Math.max(8, h * 1.5), 30, 10);
        }
        fill(0);
        textSize(20);
        textAlign(CENTER);
        P.text((h > 0 && h < 1 ? 1 : round(h)) + "%", x + 75, 37);
        P.text("for Menu", x + 86, 75);
        fill(200, 0, 0);
        P.text("Q", x + 34, 75);
        if (world === 4) {
            fill(200);
        }
    };

    // the pause menu: slides in from the left
    var menuDraw = function() {
        if (menuX <= -599) {
            return;
        }
        // (on the left side of the screen, however wide it is)
        var x = menuX - wide;
        fill(255, 255, 255, 100);
        noStroke();
        rect(-wide - 5, -5, 610 + wide * 2, 610);
        fill(255, 255, 255, 200);
        stroke(200, 0, 0, 200);
        strokeWeight(20);
        rect(x + 10, 8, 580, 584, 100);
        fill(0);
        textAlign(CENTER);
        textSize(60);
        P.text("MENU", x + 300, 100);
        fill(255, 0, 0);
        noStroke();
        rect(x + 150, 110, 300, 10, 5);
        slButton(x + 235, 190, 130, "LVL SELECT", function() {
            go("select");
        });
        slButton(x + 235, 290, 130, "CONTINUE", function() {
            menuIs = false;
        });
        fill(G.lives <= 1 ? 255 : G.lives <= 3 ? 255 : 0, G.lives <= 1 ? 0 : 100, 0);
        textSize(30);
        P.text(G.lives, x + 440, 430);
        fill(0);
        P.text(G.lives === 1 ? "Life" : "Lives", x + 500, 430);
        if (G.check) {
            fill(0, 200, 0);
        }
        else {
            fill(255, 0, 0);
        }
        P.text(G.check ? "Checkpoint\nReached" : "Checkpoint\nUnreached", x + 470, 490);
        fill(0);
        textSize(25);
        textAlign(LEFT);
        P.text("AREA", x + 80, 450);
        P.text("LEVEL", x + 80, 500);
        textSize(30);
        P.text(level - (world - 1) * 4, x + 180, 500);
        var c = areaColors[world];
        fill(c[0], c[1], c[2]);
        P.text(world === 4 ? "X" : world, x + 180, 450);
        admMenu(x);
    };
    //]

    // Cutscenes [
    // the ones the original never got to
    var sceneFade = function(t, a, b) {
        // in from a, out before b
        return 255 * constrain(Math.min((t - a) / 60, (b - t) / 60), 0, 1);
    };
    var sceneText = function(t, x, y, size, a, light) {
        textAlign(CENTER);
        textSize(size);
        fill(light ? 255 : 0, light ? 255 : 0, light ? 255 : 0, a);
        text(t, x, y);
    };
    // a guard rises up in front of Dash
    var sceneRise = function(num, name, c) {
        gridBack(num, backX);
        var t = cFrames;
        var shake = t < 90 ? random(-3, 3) : 0;
        ground(55, 330 + shake, 500, 300);
        uDirection = t < 90 ? "none" : "right";
        uFace = "norm";
        you(150, 300 + shake, 30, currentSkin);
        var y = Math.max(255, 700 - max0(t - 120) * 3);
        if (num === 4) {
            parkMast(420, y + guardFloat / 2, 90, "left");
        }
        else {
            bossGuard(440, y + guardFloat / 2, 70, "left", num);
        }
        var x = 310;
        if (t < 250) {
            x = -150 + max0(t - 230) * 23;
        }
        if (t > 400) {
            x = 310 - (t - 400) * 30;
        }
        textAlign(CENTER);
        textSize(32);
        fill(c[0], c[1], c[2]);
        text(name, x, 170);
        if (t > 480) {
            sceneDone = true;
        }
    };
    var sceneGuard3 = function() {
        sceneRise(3, "The RUBY GUARD", [255, 0, 0]);
    };
    var sceneMaster = function() {
        sceneRise(4, "The PARKOUR MASTER", [255, 255, 255]);
    };
    var sceneArea3 = function() {
        var t = cFrames;
        if (t <= 360) {
            w3back(backX);
            ground(200, 400, 600, 200);
            uDirection = "right";
            you(250, 360, 40, currentSkin);
            fill(255, 255, 255, 255 - sceneFade(t, 0, 360));
            rect(0, 0, 600, 600);
            sceneText("And So,\nDash had completed the\nthird area....", 300, 150, 37, sceneFade(t, 0, 360));
        }
        else if (t <= 720) {
            w3back(backX);
            parkMast(240, 330 + pmFloat, 120, "straight");
            fill(255, 255, 255, 255 - sceneFade(t, 360, 720));
            rect(0, 0, 600, 600);
            sceneText("...but the Parkour Master\nwasn't done with him yet", 300, 150, 37, sceneFade(t, 360, 720));
        }
        else {
            w4back(backX);
            ground(-10, 440, 370, 500);
            you(250, 400, 40, currentSkin);
            areaXlogo(450, 330, 60);
            fill(0, 0, 0, 255 - sceneFade(t, 720, 1120));
            rect(0, 0, 600, 600);
            sceneText("Nobody had ever\nseen what came next", 300, 150, 37, sceneFade(t, 720, 1120), true);
        }
        if (t > 1100) {
            sceneDone = true;
        }
    };
    var sceneEnd = function() {
        var t = cFrames;
        gridBack(t < 420 ? 4 : 1, backX);
        var light = t < 420;
        ground(-10, 440, 620, 500);
        uDirection = t < 420 ? "right" : "none";
        uFace = "open";
        var hop = t < 420 ? 0 : abs(sin(t * 5)) * 50;
        you(200, 400 - hop, 40, currentSkin);
        parkMast(370, 340 + pmFloat / 2, 80, "left");
        if (t < 420) {
            sceneText("Dash had beaten\nthe Parkour Master", 300, 150, 37, sceneFade(t, 0, 420), light);
        }
        else {
            sceneText("and so he became", 300, 130, 30, sceneFade(t, 420, 900));
            textAlign(CENTER);
            textSize(40);
            fill(255, 0, 0, sceneFade(t, 480, 900));
            text("the PARKOUR CHAMPION", 300, 190);
        }
        if (t > 900) {
            sceneDone = true;
        }
    };
    // out of the portal, into The Before (the first half is in the new game's look)
    var portalAt = function(x, y, s) {
        noStroke();
        for (var i = 0; i < 6; i++) {
            fill(i % 2 ? 0 : random(170, 220), 0, 0);
            ellipse(x, y, (s - i * s / 6) * random(0.9, 1.05), (s * 1.3 - i * s / 5) * random(0.9, 1.05));
        }
    };
    var sceneBefore = function() {
        var t = cFrames;
        w1back(backX);
        ground(-10, 420, 620, 400);
        var s = 170 * constrain(Math.min(t / 30, (330 - t) / 30), 0, 1);
        if (s > 0) {
            portalAt(130, 330, s);
        }
        if (t > 60) {
            uDirection = t < 200 ? "right" : t < 260 ? "left" : t < 330 ? "right" : "none";
            uFace = t > 330 ? "open" : "norm";
            var hop = t > 330 ? abs(sin(t * 6)) * 40 : 0;
            you(Math.min(330, 130 + (t - 60) * 2), 380 - hop, 40, currentSkin);
        }
        if (t > 140) {
            parkMast(Math.min(210, 100 + (t - 140) * 1.5), 330 + pmFloat / 2, 70, "right");
        }
        sceneText("The Before", 300, 160, 50, sceneFade(t, 200, 520));
        if (t > 480) {
            sceneDone = true;
        }
    };
    // The way up to a boss, in one smooth shot: from where you start, up the tower, and out
    // until the whole of it (and its face) is on the screen
    var shots = {};
    var towerShot = function(num) {
        var S = shots[num];
        if (!S) {
            var L = Core.load(num * 4);
            var top = L.low;
            for (var k = 0; k < L.solids.length; k++) {
                top = Math.min(top, L.solids[k].y);
            }
            var cx = (L.left + L.right) / 2;
            S = shots[num] = {
                L: L,
                from: [L.startX + 200, L.startY + 150],
                via: [cx, top + 100],
                to: [cx, (top + L.low) / 2 + 150],
                zoom: Math.min(560 / (L.right - L.left), 420 / (L.low - top + 300)),
                eyes: num === 1 ? [[2200, -2910], [2900, -2910]] : [[900, 980], [2100, 980]]
            };
        }
        var u = constrain((cFrames - 15) / 300, 0, 1);
        u = u * u * (3 - 2 * u);
        var v = 1 - u;
        var x = v * v * S.from[0] + 2 * v * u * S.via[0] + u * u * S.to[0];
        var y = v * v * S.from[1] + 2 * v * u * S.via[1] + u * u * S.to[1];
        var z = 0.8 * Math.pow(S.zoom / 0.8, u);
        gridBack(num, backX);
        var w = (320 + wide) / z, h = 320 / z;
        pushMatrix();
        translate(300, 300);
        scale(z);
        translate(-x, -y);
        for (var i = 0; i < S.L.all.length; i++) {
            var e = S.L.all[i];
            if (e.x > x + w || e.x + (e.w || 200) < x - w || e.y > y + h || e.y + (e.h || 100) < y - h || e.t === "check" || e.t === "glitch" || e.t === "wall" || e.t === "arena") {
                continue;
            }
            drawEntity(e, { x: 0, y: 0, way: 1 });
        }
        for (i = 0; i < 2; i++) {
            bossEye(S.eyes[i][0], S.eyes[i][1], 400, i ? "right" : "left");
        }
        popMatrix();
        noStroke();
        fill(255, 255, 255, 255 - cFrames * 12);
        rect(0, 0, 600, 600);
        if (cFrames > 370) {
            sceneDone = true;
        }
    };
    sceneBoss1 = function() {
        towerShot(1);
    };
    sceneBoss2 = function() {
        towerShot(2);
    };
    var scenes = { intro: sceneIntro, boss1: sceneBoss1, guard1: sceneGuard1, area1: sceneArea1, boss2: sceneBoss2, guard2: sceneGuard2, area2: sceneArea2, guard3: sceneGuard3, area3: sceneArea3, master: sceneMaster, end: sceneEnd, before: sceneBefore };
    var sceneThen = null, sceneTo = "title";
    var bars = 0;
    var showScene = function(name, done, to) {
        go("cutscene", function() {
            openScene(name, done, to);
        });
    };
    var openScene = function(name, done, to) {
        scene = name;
        sceneThen = done || null;
        sceneTo = to || "level";
        sceneDone = false;
        cFrames = 0;
        ctOpacity = 0;
        ctOpacity2 = 255;
        cutsceneX1 = 0;
        cutsceneY1 = 0;
        cutsceneS = 0;
        lvlX = 0;
        lvlY = 0;
        bars = 0;
        bossDirect = "straight";
        uDirection = "none";
        uFace = "norm";
    };
    var sceneEnds = function() {
        if (clipIs) {
            if (go("clips")) {
                clipIs = false;
            }
            return;
        }
        go(sceneTo, sceneThen);
    };
    // The original's scenes move things as they draw, so they are run once for each 1/60 of
    // a second. With none due (a fast screen) the frame is drawn again and put back.
    var sceneRun = function() {
        world = { boss2: 2, guard2: 2, area2: 2, guard3: 3, area3: 3, master: 4 }[scene] || 1;
        P.background(255);
        textAlign(CENTER);
        uFace = "norm";
        scenes[scene]();
    };
    var sceneDraw = function(due) {
        var n = bars >= 70 && !transitionIs ? due : 0;
        if (n === 0) {
            var o = [cFrames, ctOpacity, ctOpacity2, cutsceneX1, cutsceneY1, cutsceneS, lvlX, lvlY, uDirection, bossDirect];
            sceneRun();
            cFrames = o[0];
            ctOpacity = o[1];
            ctOpacity2 = o[2];
            cutsceneX1 = o[3];
            cutsceneY1 = o[4];
            cutsceneS = o[5];
            lvlX = o[6];
            lvlY = o[7];
            uDirection = o[8];
            bossDirect = o[9];
        }
        while (n-- > 0 && !sceneDone) {
            cFrames++;
            sceneRun();
        }
        fill(0);
        noStroke();
        rect(0, 600 - bars, 600, 100);
        rect(0, bars - 70, 600, 70);
        var x = 500 + wide;
        var on = over(x, 540, 90, 50);
        noFill();
        stroke(on ? 200 : 255);
        strokeWeight(6);
        rect(x, 545, 80, 40, 20);
        fill(on ? 200 : 255);
        textSize(24);
        textAlign(CENTER);
        P.text("SKIP", x + 40, 573);
        if (on && clicked) {
            clicked = false;
            host.sfx("click");
            sceneDone = true;
        }
        if (sceneDone && !transitionIs) {
            sceneEnds();
        }
    };
    //]

    // Every 1/60 of a second [
    var animate = function() {
        frameCount++;
        frames++;
        pmcCol += pmcChange;
        if (pmcCol >= 255) {
            pmcChange = -0.625;
        }
        if (pmcCol <= 150) {
            pmcChange = 0.625;
        }
        blCol += blcChange;
        if (blCol <= 120) {
            blcChange = 0.5;
        }
        if (blCol >= 160) {
            blcChange = -0.5;
        }
        bIMove += bIMChange;
        if (bIMove >= 10) {
            bIMChange = -0.3;
        }
        if (bIMove <= -10) {
            bIMChange = 0.3;
        }
        pmFloat += floatChange;
        guardFloat -= floatChange;
        if (pmFloat <= -15) {
            floatChange = 0.25;
        }
        if (pmFloat >= 15) {
            floatChange = -0.25;
        }
        // (a blink every 200 frames)
        var b = frameCount % 200;
        bBlink = b < 20 ? b : max0(40 - b);
        zCol += zColChange;
        if (zCol >= 255 || zCol <= 0) {
            zColChange = -zColChange;
        }
        zLScene = floor(frameCount / 20) % 2 + 1;
        endCircleY = endCircleY <= -400 ? 400 : endCircleY - 1;
        lvlEndCol += endColChange;
        if (lvlEndCol >= 255) {
            endColChange = -1;
        }
        if (lvlEndCol <= 0) {
            endColChange = 1;
        }
        backX -= 1.5;
        xMovement += 0.25;
        if (menuIs) {
            menuX = Math.min(0, menuX + 40);
        }
        else {
            menuX = Math.max(-600, menuX - 40);
        }
        if (dMenuIs) {
            dMenuY = Math.min(115, dMenuY + 15);
        }
        if (screen === "cutscene") {
            bars = Math.min(70, bars + 2.5);
        }
        if (screen === "title") {
            titleTick();
        }
        if (screen === "shop") {
            if (host.key("up")) {
                shopTo -= 8;
            }
            if (host.key("down")) {
                shopTo += 8;
            }
            shopTo = constrain(shopTo, 0, shopEnd());
            shopScroll += (shopTo - shopScroll) * 0.2;
        }
        if (screen === "clips") {
            if (host.key("up")) {
                clipScroll -= 6;
            }
            if (host.key("down")) {
                clipScroll += 6;
            }
            clipScroll = constrain(clipScroll, 0, clipEnd());
        }
        if (screen === "level" && G) {
            levelTick();
        }
        if (transitionIs) {
            transitionY += 25;
            if (transitionY === 100) {
                // (the screen is black)
                screen = tScreen;
                frames = 0;
                dMenuIs = false;
                dMenuY = -400;
                menuIs = false;
                menuX = -600;
                if (screen === "title") {
                    openTitle();
                }
                var f = tDo;
                tDo = null;
                if (f) {
                    f();
                }
            }
            if (transitionY >= 1500) {
                transitionIs = false;
            }
        }
    };
    //]

    // What the new game calls [
    var acc = 0;
    var draw = function(mx, my, side, dt) {
        mouseX = mx;
        mouseY = my;
        wide = side;
        var slow = screen === "level" && adminOn() && adminOn().slowmo ? 0.4 : 1;
        acc += Math.min(dt, 5) * slow;
        var due = 0;
        while (acc >= 1) {
            acc -= 1;
            due++;
            animate();
        }
        if (transitionIs) {
            clicked = false;
        }
        P.pushStyle();
        P.pushMatrix();
        basicFont = basicFont || P.createFont("sans-serif", 20);
        P.textFont(basicFont, 20);
        P.rectMode(P.CORNER);
        P.ellipseMode(P.CENTER);
        P.strokeCap(P.ROUND);
        if (screen === "title") {
            titleDraw();
        }
        else if (screen === "select") {
            selectDraw();
        }
        else if (screen === "shop") {
            shopDraw();
        }
        else if (screen === "clips") {
            clipsDraw();
        }
        else if (screen === "cutscene") {
            sceneDraw(due);
        }
        else if (screen === "level" && G) {
            levelDraw(acc);
        }
        if (transitionIs) {
            pushMatrix();
            translate(300, transitionY - 100);
            scale(Math.max(1, (300 + wide) / 330), 1.2);
            transition(0, 0);
            popMatrix();
        }
        P.popMatrix();
        P.popStyle();
        clicked = false;
    };
    return {
        // from the portal: a short scene, then the title
        enter: function(arrive) {
            load();
            transitionIs = false;
            menuIs = false;
            dMenuIs = false;
            clipIs = false;
            area = 0;
            acc = 0;
            if (arrive) {
                var intro = !save.seen.intro;
                save.seen.intro = 1;
                store();
                screen = "cutscene";
                openScene("before", function() {
                    if (intro) {
                        openScene("intro", null, "title");
                    }
                }, intro ? "cutscene" : "title");
                bars = 70;
            }
            else {
                screen = "title";
                openTitle();
            }
        },
        draw: draw,
        debug: function(k) {
            if (screen !== "level") {
                return null;
            }
            debug[k] = !debug[k];
            return debug[k];
        },
        click: function() {
            clicked = true;
        },
        admin: function(key) {
            admToggle(key);
        },
        scroll: function(d) {
            shopTo = constrain(shopTo + d * 50, 0, shopEnd());
            if (screen === "clips") {
                clipScroll = constrain(clipScroll + d * 40, 0, clipEnd());
            }
        },
        menu: function() {
            if (screen === "level" && G && !G.over && !dMenuIs && !transitionIs) {
                menuIs = !menuIs;
            }
        },
        // is he being moved now? (for the touch buttons)
        moving: function() {
            return screen === "level" && !!G && !menuIs && !dMenuIs && !G.over && !G.p.ko;
        },
        playing: function() {
            return screen === "level";
        },
        // which song to play (badly)
        song: function() {
            if (screen === "shop") {
                return "shop";
            }
            if (screen === "level" && G) {
                if (G.over) {
                    return "";
                }
                return G.fight ? world === 4 ? "final1" : "guard" + world : world === 4 ? "areaX" : "area" + world;
            }
            if (screen === "select" && area) {
                return area === 4 ? "areaX" : "area" + area;
            }
            return "title";
        },
        // for your party
        state: function() {
            if (screen !== "level" || !G) {
                return null;
            }
            var p = G.p;
            return { l: level, b: isBattle() ? 1 : 0, x: round(p.x), y: round(p.y), d: p.dir, f: p.face, s: currentSkin, k: p.ko ? 1 : 0 };
        },
        setGhosts: function(list) {
            ghosts = list;
        },
        join: function(lvl) {
            if (transitionIs || screen === "cutscene" || lvl < 1 || lvl > 16) {
                return false;
            }
            // (only as far as you've got yourself)
            if (lvl > save.unlock) {
                return false;
            }
            play(lvl, true);
            return true;
        },
        // the classic Dash, for the new game (its skin, the map, the badge)
        drawDash: function(x, y, s, dir, face) {
            uDirection = dir;
            uFace = face;
            you(x, y, s, 0);
        },
        test: { save: function() { return save; }, game: function() { return G; }, screen: function() { return screen; }, set: function(f) { f(save); store(); }, play: play, scene: showScene, area: function(n) { area = n; }, go: go }
    };
    //]
};
// (tint: a party player's color instead of red)
window.DashLegacy.drawDash = function(P, x, y, s, dir, face, tint) {
    var art = window.DashLegacy.art || (window.DashLegacy.art = window.DashLegacy(P, {}));
    var fill = P.fill;
    if (tint !== null && tint !== undefined) {
        P.fill = function(r, g, b) {
            if (r === 255 && g === 0 && b === 0) {
                fill.call(P, tint);
            }
            else {
                fill.apply(P, arguments);
            }
        };
    }
    P.pushStyle();
    P.rectMode(P.CORNER);
    art.drawDash(x, y, s, dir, face);
    P.popStyle();
    P.fill = fill;
};
