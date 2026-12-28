// Legacy Vision (DASH Parkour v1.5): the levels and the physics
// The level layouts are the ones from the original "DASH Parkour (work in progress)" and
// "DASH Brainrot". Nothing is drawn in this file (see legacy.js), so it can be tested by itself.
(function() {

    // Where the obstacles of a level go while it's being read [
    var into = null;
    var zLoc = 0;
    var thornX = [0, 0, 0, 0];

    var put = function(thing) {
        into.push(thing);
        return thing;
    };
    var ground = function(x, y, w, h) {
        put({ t: "ground", x: x, y: y, w: w, h: h });
    };
    var back = function(x, y, w, h) {
        put({ t: "back", x: x, y: y, w: w, h: h });
    };
    var lava = function(x, y, w, h) {
        put({ t: "lava", x: x, y: y, w: w, h: h });
    };
    var poison = function(x, y, w, h) {
        put({ t: "poison", x: x, y: y, w: w, h: h });
    };
    var spike = function(x, y, num) {
        put({ t: "spike", x: x, y: y, num: num, w: num * 20 });
    };
    var thorn = function(x, y, lRadius, rRadius) {
        put({ t: "thorn", x: x, y: y, l: lRadius, r: rRadius });
    };
    var trampoline = function(x, y, w) {
        put({ t: "trampoline", x: x, y: y, w: w });
    };
    var conveyorbelt = function(x, y, w, way) {
        put({ t: "belt", x: x, y: y, w: w, way: way, push: way === "right" ? 3 : -3 });
    };
    var hyperbelt = function(x, y, w, way) {
        put({ t: "hyper", x: x, y: y, w: w, way: way, push: way === "right" ? 12 : -12 });
    };
    var zapp = function(x, y, s) {
        put({ t: "zapp", x: x, y: y, s: s });
    };
    var boing = function(x, y, s) {
        put({ t: "boing", x: x, y: y, s: s });
    };
    var sign = function(x, y, say) {
        put({ t: "sign", x: x, y: y, say: say });
    };
    var arrowSign = function(x, y) {
        put({ t: "arrow", x: x, y: y });
    };
    var checkpoint = function(x, y) {
        put({ t: "check", x: x, y: y });
    };
    var lvlEnder = function(x, y) {
        put({ t: "end", x: x, y: y });
    };
    var glitchPatch = function(x, w) {
        put({ t: "glitch", x: x, w: w });
    };
    var glitchWall = function(x, x2) {
        put({ t: "wall", x: x, x2: x2 });
    };
    var launcher = function(x, y, s, goToX, goToY) {
        put({ t: "launcher", x: x, y: y, s: s, toX: goToX, toY: goToY });
    };
    // walk in here and the boss battle starts
    var arena = function(x, y, w) {
        put({ t: "arena", x: x, y: y, w: w });
    };
    var round = Math.round;
    var random = function(a, b) {
        return a + Math.random() * (b - a);
    };
    //]

    // Sign Phrases [
    var signSays = [
    
//Area One {
    
    "Hello!\nWelcome to DASH PARKOUR!\nUse the arrow keys\n to move, and please go right.",
    
    "\nWhat you see ahead of you is LAVA.\nIt will drain your health and kill you,\nand you cannot jump on LAVA.",
    
    "Here are SPIKES.\nIn addition to making you jump,\nthey also drain your health\nif you step on them.",
    
    "This is a TRAMPOLINE.\nWhen you jump on it,\nyou will spring you upward.\nSee if you can jump over that LAVA.",
    
    "This here is a CHECKPOINT.\nIt will save all of your progress\nfor you if you die.",
    
    "Uh-oh, it's a GAP!\n\nIf you fall into one of these,\nyou will immediately die.",
    
    "Great!\nYou have completed Level 1!\n\nStep on the teleporter to\nmove on to the next level.",

    "Welcome to Level 2!\n\nPlease go forward to begin\nyour challenge...",
    
    "Nice!\nNow, get ready for\nsome more!",
    
    "You've passed\nthe halfway mark!\n\nDo you have what it takes\nto finish this level, though?",
    
    "Alright, you're\ndone with that.\n\nAlmost done,\nkeep going!",

    "Now you've cleared\ntwo challenges!\n\nCan you keep\nup your streak though?",
    
    "There are some more\nobstacles up ahead.\n\nYou think you\ncan pass them?",
    
    "This thing in front of\nyou is a CONVEYORBELT\n\nWhen you jump onto it, it\nwill push you forwards",
    
    "Whew! That thing can\nmake you dizzy sometimes.\n\nAnyway, nice job!\nYou may continue.",

    "Welcome to your first BOSS BATTLE!\n\nReach the top of the \narena, and then take on the first of\nthree PARKOUR GUARDS!",
    
    "Ok, so you cleared\nthe first platform!\n\nThere are some more,\nthough. You think you'll\nwin?",
    
    "You've almost made it to the top!\nTime to take on the first PARKOUR GUARD!\n\nGood luck!",
    //}
    
//Area Two {

    "Welcome to Area Two!\n\nThis will be much harder than\nArea One, and will hold new challenges\nfor you to complete.",
    
    "You passed that,\nbut get ready for more!",

    "The thing in front of you\nis a BOING, one of two types of\nenemies in the challenge.\n\nIt will jump up and try to attack you.\nMake sure to dodge it!",
    
    "Alright, how was that?\n\n...too hard?\n\nWell, get ready for some even\ntougher challenges!",

    "You've almsost made it\nto the boss, but can you get\npast these challenges?\n\nWell, let's see!",
    
    "Ok, so you've done that.\nLet's see how you do in a\nspike-filled challenge!",

    "Well!\nWelome to your second boss level.\n\nBe prepared- \nthis won't be as easy as your\nprevious fight!",
    
    "Are you ready to fight the boss?\nStep onto the launcher!",

//}

//Area Three {
    
     "This is the third area of this challenge!\n\nThis area will\nchallenge you a lot to finish each\nlevel. Be aware,  these levels\nare very difficult!",
     
     "The enemy in front of you is a ZAPP.\n\nIt will try to run into you and paralyze you.\nDon't let it touch you!",

    "Welcome to 3-2!\nBe prepared to dash and dodge\nyour way through this level.\nMany obstacles await!",
    
    "You've reached the checkpoint!\nHalfway there!\nHowever, the rest of this won't be\neasy to complete...",
    
    "\n\nz o o o 0 0 0 0 O O O O M ! ! !",

    "So, you've\nmade it all of the way here.\nBut do you have what it takes\nto finish this?\nI guess we'll see...",
    
    "You've reached the checkpoint!\nHow will you do with these next\nchallenges though?",
    
    "You're at the last challenge.\n\nDo you have what it takes to complete\nthis one final time?",
    
    "Great job!\nNow, you may proceed to the\nnext boss level."
    
//}
    
    ];
    //]

    // Levels [

    var lvl1 = function(x, y){

        ground(x, y, 5460, 400);
        ground(x+5600, y-20, 800, 400);
        ground(x+6570, y+10, 2000, 400);
        //ground stuff

        arrowSign(x+150, y); //first part
        sign(x+360, y, signSays[0]);

        sign(x+1100, y, signSays[1]);
        lava(x+1200, y, 120, 400); //lava intro

        sign(x+1600, y, signSays[2]); //spike intro
        spike(x+1700, 380, 3);

        //a little challenge
        lava(x+2150, y, 100, 400);
        spike(x+2450, 380, 2);
        spike(x+2650, 380, 3);
        lava(x+2950, y, 100, 400);

        //Checkpoint
        sign(x+3350, y, signSays[4]);
        checkpoint(x+3500, y);

        sign(x+4000, y, signSays[3]); //trampo intro
        trampoline(x+4190, y, 120);
        lava(x+4260, y, 240, 400);
        spike(x+4750, y, 4);

        sign(x+5200, y, signSays[5]); //gap intro
        //more challenge
        lava(x+5900, y-20, 110, 400);
        spike(x+6200, y-20, 3);

        //End
        sign(x+6900, y+10, signSays[6]);
        lvlEnder(x+7200, y+10);
        ground(x+7400, y-360, 600, 500);

    };

    var lvl2 = function(x, y){

        ground(x, y, 2100, 1000);
        ground(x+3200, y+5, 500, 1000);
        ground(x+2220, y-15, 1000, 1000);
        ground(x+3800, y-20, 1100, 1000);
        ground(x+5050, y, 2830, 1000);
        ground(x+8080, y-20, 2830, 1000); //The grounds

        sign(x+360, y, signSays[7]);
        lava(x+800, y, 90, 400);
        lava(x+1000, y, 120, 400);
        spike(x+1300, y, 3);
        spike(x+1500, y, 4);
        lava(x+1800, y, 140, 400);
        spike(x+2300, y-15, 2);

        sign(x+2600, y-15, signSays[8]);
        lava(x+2750, y-15, 120, 600);
        lava(x+3000, y-15, 100, 600);
        spike(x+3350, y+5, 4);
        lava(x+4000, y-20, 130, 600);
        spike(x+4300, y-20, 4);
        lava(x+4500, y-20, 130, 400);
        spike(x+4750, y-20, 3);
        spike(x+5150, y, 2);
        lava(x+5300, y, 100, 400);

        checkpoint(x+5500, y);
        sign(x+5650, y, signSays[9]);

        trampoline(x+5900, y, 120);
        spike(x+5970, y, 3);
        spike(x+6050, y, 2);
        spike(x+6110, y, 3);
        lava(x+6300, y, 110, 600);
        trampoline(x+6550, y, 120);
        lava(x+6620, y, 190, 400);
        spike(x+6900, y, 4);
        lava(x+7250, y, 110, 400);
        spike(x+7450, y, 5);

        trampoline(x+7800, y, 120);
        lava(x+8300, y-20, 140, 600);
        spike(x+8600, y-20, 2);
        spike(x+8700, y-20, 2);

        //End
        lvlEnder(x+9100, y-20);
        ground(x+9300, y-380, 600, 500);

        arrowSign(x+150, y);

    };

    var lvl3 = function(x, y){

        ground(x, y-20, 1400, 1000);
        ground(x+1550, y, 3000, 1000);
        ground(x+4750, y+20, 4100, 1000); //Different grounds
        ground(x+9000, y, 4100, 1000); //Different grounds

        arrowSign(x+150, y-20);
        sign(x+400, y-20, signSays[11]); //Start

        lava(x+700, y-20, 120, 400);
        spike(x+900, y-20, 3);
        lava(x+1100, y-20, 120, 400);
        //First challenge

        sign(x+1750, y, signSays[13]);
        conveyorbelt(x+1850, y-29, 330, "right");
        lava(x+2300, y, 120, 400);
        spike(x+2900, y-29, 2);
        spike(x+3250, y-29, 3);
        spike(x+3400, y-29, 2);
        conveyorbelt(x+2500, y-29, 1100, "right");
        lava(x+3640, y, 120, 400);
        conveyorbelt(x+3850, y-29, 400, "left");
        spike(x+4300, y, 5); //Conveyorbelt Intro

        checkpoint(x+5000, y+20);

        trampoline(x+5300, y+20, 120);
        lava(x+5370, y+20, 190, 400);
        conveyorbelt(x+5600, y-9, 500, "right");
        lava(x+6100, y+20, 180, 400);
        spike(x+6500, y+20, 5);
        spike(x+6700, y+20, 4);
        spike(x+6850, y+20, 5);
        conveyorbelt(x+7000, y-9, 1000, "left");
        lava(x+8000, y+20, 120, 400);
        conveyorbelt(x+8120, y-9, 400, "left"); //Second challenge

        sign(x+8600, y+20, signSays[14]);
        spike(x+9100, y, 4);
        lava(x+9250, y, 130, 400); //Mini-challenge

        lvlEnder(x+9500, y);
        ground(x+9750, y-380, 600, 400); //End

    };

    var lvl5 = function(x, y){

        ground(x, y, 2020, 400);//1st ground
        ground(x+2000, y-30, 1800, 400);//2nd ground
        ground(x+5780, y+20, 2400, 400);//4th ground
        ground(x+3780, y, 2020, 400); //3rd ground
        ground(x+8430, y, 1800, 400);//5th ground
        ground(x+10380, y-10, 1800, 400);//6th ground

        arrowSign(x+150, y); //first part
        sign(x+360, y, signSays[18]);

        spike(x+700, y, 5);
        spike(x+900, y, 3);
        lava(x+1150, y, 120, 400);
        spike(x+1400, y, 3);
        spike(x+1600, y, 3);//First challenge

        lava(x+2100, y-30, 100, 400);
        lava(x+2350, y-30, 130, 400);
        spike(x+2850, y-59, 4);
        conveyorbelt(x+2700, y-59, 380, "right");
        conveyorbelt(x+3400, y-59, 400, "right");
        lava(x+3150, y-30, 110, 400);
        spike(x+3800, y, 7); //Conveyorbelt challenge

        sign(x+4200, y, signSays[19]);
        trampoline(x+4500, y, 120);
        lava(x+4570, y, 110, 400);
        lava(x+4710, y, 110, 400);
        spike(x+4900, y, 3);
        spike(x+5100, y, 5); //Third challenge

        checkpoint(x+5400, y); //Halfway there!

        lava(x+5600, y, 110, 400);
        trampoline(x+5900, y+20, 120);
        lava(x+5970, y+20, 200, 400);
        spike(x+6220, y+20, 2);
        spike(x+6320, y+20, 3);
        spike(x+6700, y-9, 2);
        spike(x+7000, y-9, 3);
        spike(x+7200, y-9, 1);
        conveyorbelt(x+6500, y-9, 800, "right");
        lava(x+7400, y+20, 100, 400);
        lava(x+7600, y+20, 120, 400); //Fourth challenge

        trampoline(x+8100, y+20, 120);
        lava(x+8600, y, 120, 400);
        spike(x+8900, y, 4);
        spike(x+9100, y, 5);
        conveyorbelt(x+9300, y-29, 500, "left");
        lava(x+9800, y, 150, 400);
        spike(x+10050, y, 4);
        //Fifth challenge

        lvlEnder(x+10700, y-10);
        ground(x+10900, y-360, 600, 500); //Ending stuff

    };

    var lvl6 = function(x, y){

        ground(x, y-20, 2050, 400);//1st ground
        ground(x+2200, y, 1380, 400);//2nd ground
        ground(x+3770, y+20, 2050, 400);//3rd ground
        ground(x+5940, y-30, 1900, 400);//4th ground
        ground(x+8050, y-30, 100, 400);//Island 1
        ground(x+8250, y-10, 100, 400);//Island 2
        ground(x+8500, y-10, 1800, 400);//5th ground
        ground(x+10450, y, 1800, 400);//6th ground

        arrowSign(x+150, y-20); //first part

        spike(x+500, y-20, 5);
        trampoline(x+630, y-20, 120);
        lava(x+700, y-20, 230, 400);
        lava(x+1100, y-20, 100, 400);
        spike(x+1300, y-20, 3);
        spike(x+1450, y-20, 4);
        spike(x+1700, y-20, 1);
        lava(x+1800, y-20, 120, 400);
        //First challenge

        sign(x+2400, y, signSays[20]);
        boing(x+2650, y-35, 40);
        //first boing
        lava(x+3000, y, 120, 400);
        spike(x+3200, y, 3);
        trampoline(x+3500, y, 120);
        //Boing Introduction

        boing(x+4000, y-15, 40);
        spike(x+4300, y+20, 4);
        lava(x+4600, y+20, 150, 400);
        spike(x+5000, y-9, 5);
        conveyorbelt(x+4750, y-9, 500, "right");
        lava(x+5250, y+20, 150, 400); //Third challenge

        checkpoint(x+5500, y+20);
        sign(x+5600, y+20, signSays[21]);

        lava(x+6200, y-30, 120, 400);
        spike(x+6400, y-30, 5);
        spike(x+6700, y-30, 3);
        spike(x+6850, y-30, 3);
        boing(x+7000, y-65, 40);
        lava(x+7300, y-30, 140, 400); //Fourth challenge

        spike(x+7800, y-59, 2);
        spike(x+8000, y-59, 3);
        conveyorbelt(x+7700, y-59, 500, "right");
        spike(x+8300, y-39, 2);
        spike(x+8450, y-39, 4);
        conveyorbelt(x+8200, y-39, 500, "left");//Belt Bridge

        lava(x+8800, y-10, 110, 400);
        trampoline(x+9100, y-10, 120);
        spike(x+9170, y-10, 11);
        boing(x+9800, y-64, 60);
        //Giga-BOING fight

        lvlEnder(x+10700, y);
        ground(x+10900, y-360, 600, 500); //Ending stuff

    };

    var lvl7 = function(x, y){

        ground(x, y, 2200, 400);//1st ground
        ground(x+2350, y-30, 950, 400);//2nd ground
        ground(x+3300, y+250, 100, 500);//Gap-ground
        ground(x+3400, y-200, 1900, 500);//3rd ground
        ground(x+5300, y+250, 150, 500);//Gap-ground
        ground(x+5450, y, 1500, 500);//4th ground
        ground(x+7080, y, 2000, 500);//5th ground
        ground(x+9220, y-20, 2000, 500);//6th ground
        ground(x+11400, y, 2000, 500);//7th ground

        arrowSign(x+150, y); //first part
        sign(x+360, y, signSays[22]);

        conveyorbelt(x+500, y-29, 500, "left");
        lava(x+1050, y, 120, 400);
        spike(x+1300, y, 3);
        lava(x+1360, y, 80, 400);
        spike(x+1600, y, 4);
        conveyorbelt(x+1700, y-29, 500, "right");
        lava(x+2500, y-30, 130, 400);
        spike(x+2800, y-30, 3);
        spike(x+3000, y-30, 4);
        trampoline(x+3210, y-30, 120);
        //First challenge

        spike(x+3600, y-200, 3);
        lava(x+3800, y-200, 140, 500);
        lava(x+4100, y-200, 120, 500);
        spike(x+4300, y-200, 4);
        spike(x+4500, y-200, 2);
        conveyorbelt(x+4650, y-229, 400, "right");
        spike(x+5150, y-200, 1); //High-up challenge

        checkpoint(x+5700, y);

        spike(x+5900, y, 3);
        boing(x+6400, y-35, 40);
        lava(x+6500, y, 100, 400);
        lava(x+6700, y, 120, 400);
        trampoline(x+7400, y, 120);
        lava(x+7470, y, 230, 400); //Third challenge

        sign(x+7900, y, signSays[23]);
        spike(x+8100, y, 4);
        spike(x+8300, y, 5);
        spike(x+8500, y, 2);
        spike(x+8700, y, 2);
        spike(x+8710, y-20, 1);
        spike(x+8810, y, 1);
        spike(x+8900, y, 2);
        spike(x+8910, y-20, 1);
        spike(x+9400, y-20, 4);
        spike(x+9600, y-20, 3);
        spike(x+9610, y-40, 2);
        spike(x+9620, y-60, 1); //Spike Challenge

        lava(x+10000, y-20, 120, 400);
        lava(x+10800, y-20, 120, 400);
        boing(x+10200, y-55, 40);
        spike(x+11000, y-20, 2);
        trampoline(x+11140, y-20, 120);
        lava(x+11600, y, 130, 400);//Fifth challenge

        lvlEnder(x+12000, y);
        ground(x+12200, y-360, 600, 500); //Ending stuff

    };

    var lvl9 = function(x, y){

        ground(x, y, 3500, 400);//1st ground
        ground(x+3620, y-20,3000, 400);//2nd ground
        ground(x+6750, y, 2500, 400); //3rd ground
        ground(x+9400, y, 1600, 400); //4th ground
        ground(x+11130, y-20, 1050, 400); //5th ground
        ground(x+12310, y, 1050, 400); //6th ground

        arrowSign(x+150, y); //first part
        sign(x+360, y, signSays[26]);

        lava(x+500, y, 120, 400);
        lava(x+750, y, 130, 400);
        lava(x+750, y, 130, 400);
        conveyorbelt(x+900, y-29, 500, "left");
        lava(x+1400, y, 150, 400);
        trampoline(x+1600, y, 120);
        lava(x+1670, y, 200, 400);
        lava(x+2000, y, 140, 400);
        lava(x+2300, y, 100, 400);
        conveyorbelt(x+2500, y-29, 500, "right");
        lava(x+3000, y, 180, 400);
        lava(x+3300, y, 100, 400);
        //Lava Challenge

        sign(x+3700, y-20, signSays[27]);
        zapp(x+zLoc+3800, y-75, 70);
        spike(x+4200, y-20, 3);
        lava(x+4400, y-20, 130, 400);
        spike(x+4600, y-20, 2);
        lava(x+5050, y-20, 100, 400);
        spike(x+5300, y-20, 4);
        zapp(x+zLoc+4700, y-75, 70);
        lava(x+5500, y-20, 100, 400);
        spike(x+5700, y-20, 2);
        spike(x+5800, y-20, 2);
        zapp(x+zLoc+5850, y-75, 70);
        //Zapp Introduction

        checkpoint(x+6900, y); //Checkpoint

        spike(x+7100, y, 4);
        lava(x+7300, y, 120, 400);
        spike(x+7500, y, 2);
        spike(x+7600, y, 4);
        zapp(x+7700+zLoc, y-55, 70);
        spike(x+8400, y-29, 3);
        conveyorbelt(x+8200, y-29, 500, "right");
        boing(x+9000, y-35, 40);
        //3rd challenge

        lava(x+9500, y, 150, 400);
        lava(x+9750, y, 100, 400);
        spike(x+9950, y, 3);
        spike(x+10100, y, 2);
        trampoline(x+10200, y, 120);
        lava(x+10270, y, 230, 400);
        spike(x+10600, y, 4);
        //4th challenge

        zapp(x+11500+(zLoc*2), y-100, 100);
        trampoline(x+11200, y-20, 120);
        trampoline(x+11500, y-20, 120);
        trampoline(x+11800, y-20, 120);
        trampoline(x+12100, y-20, 120);
        // Zapp miniboss

        lvlEnder(x+12600, y);
        ground(x+12800, y-360, 600, 500); //Ending stuff

    };

    var lvl10 = function(x, y){

        ground(x, y, 500, 400);//1st ground
        ground(x+620, y-30, 1200, 400);//2st ground
        ground(x+1950, y-10, 1200, 400);//3rd ground
        ground(x+3300, y+10, 1200, 400);//4th ground
        ground(x+4620, y, 1500, 400);//5th ground
        ground(x+6270, y+30, 1500, 400);//6th ground
        ground(x+7970, y-20, 1600, 400);//7th ground
        ground(x+9700, y, 2000, 400);//8th ground
        ground(x+11820, y-30, 1000, 400);//9th ground
        ground(x+12980, y, 1000, 400);//10th ground
        //a lotta grounds this time

        arrowSign(x+150, y); //first part
        sign(x+360, y, signSays[28]);

        lava(x+800, y-30, 130, 400);
        spike(x+1000, y-30, 4);
        spike(x+1200, y-30, 3);
        trampoline(x+1400, y-30, 120);
        lava(x+1470, y-30, 230, 400);
        spike(x+2100, y-10, 4);
        lava(x+2300, y-10, 150, 400);
        trampoline(x+2600, y-10, 120);
        spike(x+2670, y-10, 11);
        spike(x+3000, y-10, 2);
        //1st challenge

        boing(x+3500, y-25, 40);
        lava(x+3600, y+10, 130, 400);
        spike(x+3800, y+10, 2);
        spike(x+4200, y+10, 2);
        zapp(x+4050+zLoc, y-45, 70);
        lava(x+5000, y, 120, 400);
        zapp(x+4700+zLoc, y-55, 70);
        spike(x+5200, y, 2);
        spike(x+5300, y, 2);
        lava(x+5500, y, 150, 400);
        boing(x+5700, y-35, 40);
        spike(x+5900, y, 3);
        spike(x+6400, y+30, 3);
        zapp(x+6300+zLoc, y-25, 70); //Zapp + Boing challenge

        checkpoint(x+6750, y+30);
        sign(x+6850, y+30, signSays[29]); //Checkpoint

        lava(x+7000, y+30, 130, 400);
        lava(x+7200, y+30, 140, 400);
        lava(x+7400, y+30, 150, 400);
        trampoline(x+7660, y+30, 120);
        spike(x+8100, y-20, 3);
        spike(x+8300, y-20, 4);
        spike(x+8450, y-20, 2);
        lava(x+8600, y-20, 140, 400);
        spike(x+8850, y-20, 3);
        lava(x+9000, y-20, 100, 400);
        spike(x+9270, y-20, 12);
        trampoline(x+9200, y-20, 120);
        //3rd challenge

        spike(x+9800, y-29, 3);
        spike(x+10000, y-29, 3);
        conveyorbelt(x+9700, y-29, 500, "left");
        spike(x+10400, y-29, 2);
        spike(x+10600, y-29, 4);
        conveyorbelt(x+10300, y-29, 500, "right");
        lava(x+10800, y, 110, 400);
        sign(x+11000, y, signSays[30]);
        conveyorbelt(x+11100, y-29, 400, "right");
        lava(x+11500, y, 110, 400);
        spike(x+12300, y-59, 4);
        conveyorbelt(x+12000, y-59, 500, "left");
        lava(x+12600, y-30, 120, 400);
        //Conveyorbelt Land

        lvlEnder(x+13300, y);
        ground(x+13500, y-360, 600, 500); //Ending stuff

    };

    var lvl11 = function(x, y){

        ground(x, y, 1800, 400);//1st ground
        ground(x+1950, y-30, 1050, 400);//2nd ground
        ground(x+3150, y+10, 200, 100);
        ground(x+3450, y-50, 400, 100);
        ground(x+3950, y, 120, 100);
        ground(x+4200, y-20, 300, 100);
        ground(x+4600, y+20, 300, 100);
        ground(x+5000, y, 600, 100);
        ground(x+5700, y+30, 300, 100);
        ground(x+6100, y-10, 200, 100);
        ground(x+6400, y, 1000, 400); //3rd ground
        ground(x+7530, y-20, 4170, 400); //4th ground
        ground(x+11840, y-50, 100, 400); //5th ground
        ground(x+12100, y-50, 100, 400); //6th ground
        ground(x+12300, y-50, 1500, 400); //7th ground
        ground(x+14000, y, 1500, 400); //8th ground

        arrowSign(x+150, y); //first part
        sign(x+360, y, signSays[31]);

        conveyorbelt(x+600, y-29, 500, "left");
        lava(x+1150, y, 150, 400);
        spike(x+1400, y, 4);
        spike(x+1550, y, 2);
        spike(x+1650, y, 2);
        lava(x+2100, y-30, 130, 400);
        lava(x+2400, y-30, 150, 400);
        zapp(x+2200+zLoc, y-85, 70);
        spike(x+2700, y-30, 4);
        spike(x+2900, y-30, 3);
        //First challenge

        spike(x+3550, y-50, 3);
        lava(x+3700, y-50, 100, 400);
        trampoline(x+3990, y, 120);
        lava(x+4300, y-20, 120, 400);
        spike(x+4700, y+20, 2);
        spike(x+4800, y+20, 2);
        lava(x+5200, y, 130, 400);
        spike(x+5400, y, 2);
        spike(x+5800, y+30, 4); //Islands

        sign(x+6600, y, signSays[32]);
        checkpoint(x+6750, y); //checkpoint

        spike(x+7000, y, 3);
        spike(x+7150, y, 4);
        lava(x+7700, y-20, 130, 400);
        spike(x+7900, y-20, 4);
        boing(x+8000, y-55, 40);
        lava(x+8100, y-20, 150, 400);
        lava(x+8400, y-20, 100, 400);
        spike(x+8600, y-20, 5);
        spike(x+8750, y-20, 2);
        trampoline(x+8930, y-20, 120);
        boing(x+9300, y-55, 40);
        lava(x+9000, y-20, 250, 400);
        spike(x+9400, y-20, 3);
        spike(x+9550, y-20, 3);
        spike(x+9700, y-20, 5);
        lava(x+9900, y-20, 150, 400); //3rd challenge

        sign(x+10100, y-20, signSays[33]);
        lava(x+10200, y-20, 100, 400);
        lava(x+10400, y-20, 140, 400);
        lava(x+10600, y-20, 90, 400);
        spike(x+10800, y-20, 3);
        spike(x+10900, y-20, 5);
        spike(x+11100, y-20, 2);
        trampoline(x+11300, y-20, 120);
        lava(x+11370, y-20, 230, 400);
        trampoline(x+11620, y-20, 120);
        spike(x+12450, y-79, 1);
        spike(x+12350, y-79, 2);
        conveyorbelt(x+12300, y-79, 250, "right");
        spike(x+12600, y-79, 3);
        spike(x+12700, y-79, 1);
        conveyorbelt(x+12550, y-79, 250, "left");
        boing(x+12500, y-140, 100);
        trampoline(x+13000, y-50, 120);
        trampoline(x+13300, y-50, 120);
        trampoline(x+13600, y-50, 120);
        zapp(x+13100+zLoc*1.8, y-155, 130);
        //"Final" challenge

        sign(x+14100, y, signSays[34]);
        lvlEnder(x+14300, y);
        ground(x+14500, y-360, 600, 500); //Ending stuff

    };

    var lvl13 = function(x, y){

        ground(x, y, 1100, 400);//1st ground
        ground(x+1250, y-30, 1100, 400);//2nd ground
        ground(x+2500, y, 3500, 400);//3rd ground
        ground(x+6300,y,10000,400);
        ground(x+6000, y-200, 400,600);

        arrowSign(x+150, y); //first part
        sign(x+360, y, "We"+round(random(0,9))+"come to Area X.\nth"+round(random(0,9))+" f"+round(random(10, 99)) + "al ar"+ round(random(0,9)) + "a");

        lava(x+500, y, 140, 400);
        spike(x+680, y, 4);
        spike(x+800, y, 5);
        sign(x+1400, y-30, "This is not normal lava.\nIt is glitched and will kill you instantly.\nOtherwise know as POISON");
        poison(x+1600, y-30, 140, 400);
        spike(x+1785, y-30, 1);
        lava(x+1850, y-30, 140, 400);
        spike(x+2050, y-30, 5);
        spike(x+2200, y-30, 3);
        //Poison introduction

        trampoline(x+2700, y, 120);
        poison(x+2770, y, 200, 400);
        sign(x+3200, y, "This right here is a GLITCH PATCH.\nIt passively drains your health.\nGet through this patch fast!");
        glitchPatch(x+3400, 1300);
        spike(x+4300,y-29,4);
        conveyorbelt(x+3500, y-29, 300, "left");
        spike(x+3800, y, 6);
        conveyorbelt(x+4000,y-29,500,"right");
        lava(x+4500,y,200,1000);
        spike(x+5000,y,7);
        spike(x+5300,y,7);
        boing(x+5500, y-45, 40);
        trampoline(x+5920,y,120);
        spike(x+6200,y-200,6);
        spike(x+6400,y,8);
        zapp(x+6500+zLoc, y-55, 70);
        poison(x+7000,y,140,300);
        spike(x+7200,y,4);

        checkpoint(x+7500,y); //Checkpoint

        sign(x+7700,y,"Halfway there!\nNow, up here is lots and lots of lava.\nBe careful!");
        lava(x+8000,y,140,400);
        lava(x+8190,y,142,400);
        lava(x+8380,y,144,400);
        lava(x+8570,y,146,400);
        lava(x+8760,y,148,400);
        lava(x+8950,y,150,400);
        lava(x+9140,y,148,400);
        lava(x+9330,y,146,400);
        lava(x+9520,y,144,400);
        lava(x+9710,y,142,400);
        lava(x+9900,y,140,400);
        sign(x+10100,y,"Nice!\nGood job getting past all of that.\nHowever, its not over yet!");//Lava Spree

        spike(x+10200,y,6);
        poison(x+10450,y,100,400);
        conveyorbelt(x+11000,y-29,1000,"right");
        spike(x+11400,y-29,6);
        spike(x+11770,y-29,6);
        poison(x+12000,y,110,400);
        lava(x+12300,y,100,400);
        spike(x+12400,y,2);
        spike(x+12400,y-20,1);
        spike(x+12500,y,6);
        conveyorbelt(x+13000,y-29,1500,"right");
        spike(x+14000,y-29,1);
        glitchPatch(x+12200,2000);
        lvlEnder(x+15000,y,600,500);
    };

    var lvl14 = function(x, y){

        arrowSign(x+150, y); //first part
        ground(x, y, 400, 30);
        ground(x, y, 30, 300);
        ground(x+370, y, 30, 300);
        ground(x-340, y, 240, 130);
        poison(x+30, y+ 30, 340, 300);
        ground(x-1000, y, 700, 1000);
        poison(x-600, y, 165, 1000);
        lava(x-900, y, 165, 300);
        ground(x-1300, y-50, 150, 300);

        boing(x-1200, y-87, 40);

        ground(x-1700, y + 20, 200, 400);
        conveyorbelt(x-1700, y+5, 200, "left");
        ground(x-2000, y, 200, 2000);

        ground(x-2350, y, 200, 400);
        spike(x-2320, y, 3);
        ground(x-4000, y, 1500, 400);

        lava(x-3100, y, 140, 300);
        thorn(x-2950+thornX[0], y, x-3200, x-2800, 0);
        sign(x-2700, y, "This is a THORN.\n\nIt is a form of a spike \nthat will follow you\nwithin a certain radius.");
        conveyorbelt(x-6000, y-29, 2800, "left");
        thorn(x-3400+thornX[1]*1.5, y-30, x-6000, x-3300, 1);
        spike(x-3400, y-29, 5);
        spike(x-3800, y-29, 5);
        spike(x-4200, y-29, 5);
        spike(x-4600, y-29, 5);
        spike(x-5000, y-29, 5);
        spike(x-5400, y-29, 5);
        spike(x-5800, y-29, 5);
        ground(x-7000, y, 1000, 600);

        thorn(x-6200+thornX[2], y, x-7000, x-6050, 2);
        // lol if you get zapped then 3 boings are slapping you hehee
        boing(x-6200, y-37, 40);
        zapp(x-6800+zLoc*2, y-55, 70);

        ground(x-7650, y+100, 250, 600);
        ground(x-7450, y+50, 200, 600);
        ground(x-7350, y, 200, 600);
        poison(x-7300, y, 100, 300);
        trampoline(x-7610, y+100, 120);
        ground(x-8000, y-230, 300, 900);

        checkpoint(x-8600, y);

        ground(x-9000, y, 1020, 400);
        poison(x-8300, y, 140, 275);
        ground(x-17000, y,7860, 400);
        conveyorbelt(x-9000, y-29, 150, "left");
        conveyorbelt(x-9300, y-29, 150, "right");
        lava(x-9440, y, 140, 275);
        boing(x-10000, y-37, 40);
        poison(x-9640, y, 140, 275);
        spike(x-9900, y, 1);
        lava(x-10100, y, 140, 275);
        spike(x-10300, y, 3);
        spike(x-10500, y, 4);
        spike(x-10700, y, 5);
        poison(x-10900, y, 140, 275);
        spike(x-11100, y, 7);
        spike(x-11300, y, 6);
        spike(x-11500, y, 5);
        spike(x-11700, y, 4);
        zapp(x-11000+zLoc*2, y-55, 70);
        lava(x-11900, y, 140, 275);
        spike(x-12100, y, 2);
        spike(x-12300, y, 1);
        lava(x-12300,y,100,400);
        thorn(x-12400+thornX[3]*1.3, y, x-14200, x-12200, 3);
        spike(x-12400,y,2);
        spike(x-12400,y-20,1);
        spike(x-12500,y,6);
        conveyorbelt(x-13000,y-29,150,"right");
        spike(x-14000,y-29,1);
        spike(x-14000,y-59,1);
        spike(x-14000,y-89,1);

        glitchPatch(x-14200,2000);
        poison(x-13200, y,  130, 300);
        spike(x-13500,y,4);
        spike(x-13700,y,2);
        lava(x-14200, y,  130, 300);
        poison(x-14500, y,  130, 300);

        zapp(x-14600+zLoc, y-55, 70);

        lvlEnder(x-15200,y,600,500);
    };

    var lvl15 = function(x,y){
        ground(x,y,1500,500);
        ground(x+1500,y-100,200,500);
        glitchWall(x+500,x+9000);
        sign(x+400,y,"when you pass this wall, dont stop moving...");
        poison(x+1700,y-100,100,500);
        ground(x+1800,y,4000,500);
        hyperbelt(x+2200,y-29,120,"left");
        lava(x+2500,y,100,1000);
        trampoline(x+3000,y,120);
        spike(x+2950,y-150,6);
        poison(x+3200,y,100,300);
        zapp(x+zLoc+3400, y-75, 70);
        zapp(x+zLoc+3800, y-75, 70);
        conveyorbelt(x+4500,y-29,100,"left");
        
        // (new from here: the original stopped at the conveyorbelt)
        spike(x+4900, y, 5);
        lava(x+5200, y, 120, 400);
        spike(x+5500, y, 4);

        ground(x+5930, y, 1500, 500);
        lava(x+6100, y, 140, 400);
        spike(x+6400, y, 3);
        conveyorbelt(x+6600, y-29, 200, "left");
        spike(x+6900, y, 4);
        trampoline(x+7120, y, 120);
        poison(x+7190, y, 210, 400);

        ground(x+7560, y-30, 1750, 500);
        spike(x+7750, y-30, 4);
        lava(x+7980, y-30, 130, 400);
        poison(x+8250, y-30, 120, 400);
        hyperbelt(x+8600, y-59, 300, "right");
        spike(x+9100, y-30, 2);

        ground(x+9450, y, 1900, 500);
        sign(x+9650, y, "You outran it...\n\nI didn't think anyone could.");
        lvlEnder(x+10500, y);

    };
    //]

    // Bosses [
    // (the towers: s is 400)
    var boss1 = function(x, y, s) {
        back(x+s*3.78, y-s*3, s*5, s/1.25);
        back(x+s*3.78, y-s*4, s*5, s/1.25);
        ground(x+s*3.78, y-s*2.2, s*5, s*4);

        //Layer 1
        ground(x-s/5, y-s/10, s*4, s/2.5);
        sign(x+s, y-s/10, signSays[15]);
        spike(x+s*2, y-s/10, 3);
        trampoline(x+s*3.5, y-s/10, 120);

        //Layer 2
        ground(x-s*1.7, y-s*1.15, s*5, s/2.5);
        sign(x+s*2.5, y-s*1.15, signSays[16]);
        spike(x+s*1.6, y-s*1.15, 3);
        lava(x+s/1.8, y-s*1.15, 100, 130);
        spike(x-s/1.5, y-s*1.15, 4);
        trampoline(x-s*1.5, y-s*1.15, 120);

        //Layer 3
        ground(x-s*1.2, y-s*2.2, s*14, s/2.5);
        conveyorbelt(x+s/9, y-s*2.27, s, "right");
        lava(x+s*1.4, y-s*2.2, 120, 100);
        conveyorbelt(x+s*2.5, y-s*2.27, s, "right");
        spike(x+s*3.7, y-s*2.2, 3);
        lava(x+s*5.5, y-s*2.2, 120, 130);
        lava(x+s*7, y-s*2.2, 140, 130);
        spike(x+s*10, y-s*2.2, 4);
        spike(x+s*11.5, y-s*2.2, 5);
        trampoline(x+s*12.5, y-s*2.2, 120);

        //Layer 4
        ground(x+s*3.78, y-s*3.3, s*5, s/2.5);
        ground(x+s*2, y-s*3.3, s*10.3, s/2.5);
        trampoline(x+s*10.5, y-s*3.3, 120);
        lava(x+s*9.9, y-s*3.3, 210, 100);
        spike(x+s*8, y-s*3.3, 2);
        spike(x+s*7.4, y-s*3.3, 3);
        spike(x+s*5.7, y-s*3.3, 5);
        lava(x+s*3.2, y-s*3.3, 130, 100);
        trampoline(x+s*2.2, y-s*3.3, 120);

        //Layer 5
        ground(x+s/3, y-s*4.35, s*1.67, s/2.5);
        launcher(x+s/2, y-s*4.38, s/5, x+s*2, y-s*8.6);

        //Layer 6
        ground(x+s*1.8, y-s*8.48, s*3, s/2.5);
        checkpoint(x+s*2.8, y-s*8.48);
        trampoline(x+s*3.5, y-s*8.48, 120);
        sign(x+s*3, y-s*8.48, signSays[17]);

        //Top Layer
        ground(x+s*3.78, y-s*9.5, s*5, s*5.65);
        arrowSign(x+s*4, y-s*9.5);
        arena(x+s*6, y-s*9.5, 80);
    };

    var boss2 = function(x, y, s) {
        ground(x, y, s*7, s*3.5);

        //Branch 1
        ground(x-s*6, y-s*1.4, s*5.25, s*0.7);
        arrowSign(x-s*5.5, y-s*1.4);
        sign(x-s*5, y-s*1.4, signSays[24]);
        lava(x-s*4, y-s*1.4, 120, s*0.6);
        lava(x-s*3.4, y-s*1.4, 100, s*0.6);
        spike(x-s*2.7, y-s*1.4, 3);
        spike(x-s*2, y-s*1.47, 3);
        conveyorbelt(x-s*2.2, y-s*1.47, 300, "right");
        lava(x-s*1.46, y-s*1.4, 100, s*0.6);
        launcher(x-s, y-s*1.43, s/5, x+s*2, y-s*2.8);

        //Branch 2
        ground(x+s*0.5, y-s*2.8, s*7.75, s*0.7);
        trampoline(x+s*2.5, y-s*2.8, 120);
        lava(x+s*2.68, y-s*2.8, 230, s*0.6);
        spike(x+s*3.6, y-s*2.8, 4);
        spike(x+s*4, y-s*2.8, 3);
        lava(x+s*5, y-s*2.8, 130, s*0.6);
        boing(x+s*5, y-s*2.8-35, 40);
        spike(x+s*6.3, y-s*2.8, 2);
        lava(x+s*5.7, y-s*2.8, 120, s*0.6);
        launcher(x+s*6.7, y-s*2.83, s/5, x+s*12.6+500, y-s*0.99);
        lava(x+s*7, y-s*2.8, 480, s*0.6);
        lava(x+s*0.5, y-s*2.8, 480, s*0.6); //lava barriers

        //Branch 3
        ground(x+s*7.7+500, y-s*0.99, s*5.25, s*0.7);
        checkpoint(x+s*12.3+500, y-s*0.99);
        conveyorbelt(x+s*11.5+500, y-s*0.99-29, 300, "right");
        lava(x+s*11.15+500, y-s*0.99, 130, s*0.6);
        trampoline(x+s*10.5+500, y-s*0.99, 120);
        spike(x+s*10.02+500, y-s*0.99, 8);
        spike(x+s*9.4+500, y-s*0.99, 3);
        spike(x+s*9+500, y-s*0.99, 2);
        lava(x+s*8.5+500, y-s*0.99, 130, s*0.6);
        boing(x+s*9+500, y-s*0.99-35, 40);
        sign(x+s*8.2+500, y-s*0.99, signSays[25]);
        launcher(x+s*7.8+500, y-s*1.02, s/5, x+s*6.5, y);

        arena(x+s*3.4, y, 80);
    };

    // (the original stopped before its boss: the way up to the top and the fight are new)
    var boss3 = function(x, y, s) {
        back(x+s*2, y-s/1.1, s, s);
        back(x+s*2.4, y-s*3.6, s*8, s*5.6);
        ground(x+s*2, y, s, s+s*1.3);
        ground(x+s*2, y+s*1.8, s*7, s/2);
        ground(x+s*2, y+s/1.15, s*3, s);
        ground(x+s*2, y+s*1.55, s*5, s/2);
        ground(x+s*2, y-s*4, s/2, s*3.4); //Left wall
        ground(x+s*2, y-s*4, s*8.8, s/2);

        //Entrance
        arrowSign(x+s/3, y);
        ground(x, y, s*3, s);
        sign(x+s, y, "This is the last tower.\n\nThe third PARKOUR GUARD is waiting\nat the top of it...");
        lava(x+s*2.2, y, s/3, s/3);
        ground(x+s*3, y-s*4, s*0.2, s*3.67);

        //Segment 1
        ground(x+s*2, y+s/2.2, s*2, s/2);
        ground(x+s*3.96, y+s/1.15, s*1, s/2);
        ground(x+s*4.9, y+s*1.2, s*2, s/2);
        ground(x+s*6.86, y+s*1.55, s*1, s/2);
        ground(x+s*7.80, y+s*1.8, s*3, s/2);
        ground(x+s*10.2, y-s*4, s*0.6, s*6); //Right wall
        lava(x+s*3.3, y+s/2.2, s/3, s/3);
        spike(x+s*4.7, y+s/1.15, 3);
        spike(x+s*4.2, y+s/1.15, 1);
        spike(x+s*5.5, y+s*1.2, 4);
        zapp(x+zLoc+s*8.3, y+s*1.656, 70);
        launcher(x+s*9.9, y+s*1.77, s/5, x+s*3.42, y-s*0.4);

        //Segment 2
        ground(x+s*3.2, y-s/3, s*2, s/4);
        ground(x+s*3.5, y-s/1.7, s*2, s/3);
        ground(x+s*5.2, y-s/1.2, s*2.9, s/2);
        ground(x+s*6, y-s*1.1, s*1.2, s/3);
        conveyorbelt(x+s*3.6, y-s/1.53, s*1.4, "right");
        spike(x+s*5, y-s/1.7, 4);
        lava(x+s*6.2, y-s*1.1, 120, 100);
        lava(x+s*6.7, y-s*1.1, 120, 100);

        //Segment 3
        trampoline(x+s*6.2, y+s*1.2, 120);
        ground(x+s*6.5, y+s/1.8, s*1.1, s/3.5);
        spike(x+s*6.8, y+s/1.8, 4);
        ground(x+s*7.3, y+s/3, s*1.1, s/1.97);
        spike(x+s*7.5, y+s/3, 1);
        ground(x+s*7.8, y+s/10, s, s/2);
        trampoline(x+s*8.27, y+s/10, 120);
        ground(x+s*8.5, y-s/1.3, s*1.1, s);
        checkpoint(x+s*8.6, y-s/1.3);

        //To the top
        launcher(x+s*9.2, y-s*0.8, s/5, x+s*4.2, y-s*2.4);
        ground(x+s*4, y-s*2.2, s*3.6, s/4);
        sign(x+s*4.6, y-s*2.2, "There he is.\n\nHe has the powers of\nboth of the other guards!");
        spike(x+s*5.4, y-s*2.2, 3);
        arena(x+s*6.6, y-s*2.2, 80);
    };

    // X-4 never had a level: a last run, and then the Parkour Master himself
    var lvl16 = function(x, y) {
        ground(x, y, 1500, 400);
        ground(x+1640, y-30, 1300, 400);
        ground(x+3080, y, 2400, 400); //The grounds

        arrowSign(x+150, y);
        sign(x+360, y, "So you made it...\n\nNobody has ever\ngotten this far.");
        lava(x+550, y, 130, 400);
        spike(x+800, y, 4);
        poison(x+1000, y, 130, 400);
        spike(x+1280, y, 3);

        trampoline(x+1800, y-30, 120);
        poison(x+1870, y-30, 220, 400);
        zapp(x+2150+zLoc, y-85, 70);
        spike(x+2700, y-30, 4);

        hyperbelt(x+3200, y-29, 400, "right");
        poison(x+3700, y, 140, 400);
        spike(x+3950, y, 5);

        checkpoint(x+4300, y);
        sign(x+4500, y, "The PARKOUR MASTER is right here.\n\nBeat him, and THE BEFORE\nis all yours.");
        arena(x+5000, y, 80);
    };
    //]

    // Dash Brainrot levels [
    // (from "DASH Brainrot", moved around wherever it was impossible)
    var poopSays = [
        "AHHHHHHHHHHHHHHH IT SMELLS AHHHHHHHHHHHHHHH\nIT SMELLS AHHHHHHHHHHHHHHH\nIT SMELLS AHHHHHHHHHHHHHHH IT SMELLS\nAHHHHHHHHHHHHHHH IT SMELLS\nAHHHHHHHHHHHHHHH IT SMELLS SKIBIDI TOILET \ud83d\ude2d",
        "What you see ahead of you is POOP.\njump in for free coins!",
        "Here is some CRUSTY POOP.\nThey give turbulance and free coins!",
        "Ok this is the end just click off please",
        "you should really just play the real WIP",
        "just click off this game sucks",
        "Great!\nYou have completed Level 1!\n\nUnfortunately there are more.",
        "Welcome to Area 2.\nThis will be much harder than Area 1.",
        "This is a HYPERBELT.\nIt is a CONVEYORBELT but much faster."
    ];

    var poop1 = function(x, y) {
        ground(x, y, 5460, 400);
        ground(x+5600, y-20, 800, 400);
        ground(x+6570, y+10, 2000, 400);

        arrowSign(x+150, y);
        sign(x+360, y, poopSays[0]);
        sign(x+1100, y, poopSays[1]);
        lava(x+1200, y, 120, 400);
        sign(x+1600, y, poopSays[2]);
        spike(x+1700, y, 3);

        lava(x+2150, y, 110, 400);
        spike(x+2450, y, 2);
        spike(x+2650, y, 3);
        lava(x+2900, y, 100, 400);

        sign(x+3350, y, poopSays[4]);
        checkpoint(x+3500, y);
        sign(x+4000, y, poopSays[3]);
        trampoline(x+4190, y, 120);
        lava(x+4260, y, 240, 400);
        spike(x+4720, y, 4);

        sign(x+5200, y, poopSays[5]);
        lava(x+5850, y-20, 110, 400);
        spike(x+6150, y-20, 3);

        sign(x+6900, y+10, poopSays[6]);
        lvlEnder(x+7200, y+10);
        ground(x+7400, y-360, 600, 500);
    };

    var poop2 = function(x, y) {
        ground(x, y, 2100, 1000);
        ground(x+2220, y-15, 980, 1000);
        ground(x+3200, y+5, 500, 1000);
        ground(x+3800, y-20, 1100, 1000);
        ground(x+5050, y, 2830, 1000);
        ground(x+8080, y-20, 2830, 1000);

        arrowSign(x+150, y);
        sign(x+360, y, poopSays[4]);
        lava(x+800, y, 90, 400);
        lava(x+1000, y, 120, 400);
        spike(x+1300, y, 3);
        spike(x+1500, y, 4);
        lava(x+1800, y, 140, 400);
        spike(x+2330, y-15, 2);

        sign(x+2600, y-15, poopSays[1]);
        lava(x+2750, y-15, 120, 600);
        lava(x+3000, y-15, 100, 600);
        spike(x+3350, y+5, 4);
        lava(x+4000, y-20, 130, 600);
        spike(x+4300, y-20, 4);
        lava(x+4500, y-20, 130, 400);
        spike(x+4720, y-20, 3);
        spike(x+5150, y, 2);
        lava(x+5300, y, 100, 400);

        checkpoint(x+5500, y);
        sign(x+5650, y, poopSays[5]);
        trampoline(x+5900, y, 120);
        spike(x+5970, y, 3);
        spike(x+6050, y, 2);
        spike(x+6110, y, 3);
        lava(x+6350, y, 110, 600);
        trampoline(x+6600, y, 120);
        lava(x+6670, y, 190, 400);
        spike(x+6980, y, 4);
        lava(x+7250, y, 110, 400);
        spike(x+7500, y, 4);
        trampoline(x+7800, y, 120);
        lava(x+8300, y-20, 140, 600);
        spike(x+8600, y-20, 2);
        spike(x+8780, y-20, 2);

        lvlEnder(x+9100, y-20);
        ground(x+9300, y-380, 600, 500);
    };

    var poop3 = function(x, y) {
        ground(x, y-20, 1400, 1000);
        ground(x+1550, y, 3000, 1000);
        ground(x+4700, y, 5000, 1000);

        arrowSign(x+150, y-20);
        sign(x+400, y-20, poopSays[5]);
        lava(x+700, y-20, 120, 400);
        spike(x+900, y-20, 3);
        lava(x+1100, y-20, 120, 400);

        sign(x+1750, y, poopSays[8]);
        conveyorbelt(x+1850, y-29, 330, "right");
        lava(x+2300, y, 120, 400);
        spike(x+2900, y-29, 2);
        spike(x+3250, y-29, 3);
        conveyorbelt(x+2500, y-29, 1100, "right");
        lava(x+3640, y, 120, 400);
        conveyorbelt(x+3850, y-29, 400, "left");
        spike(x+4300, y, 5);

        checkpoint(x+5000, y);
        trampoline(x+5300, y, 120);
        lava(x+5370, y, 190, 400);
        spike(x+5900, y, 4);
        hyperbelt(x+6200, y-29, 700, "right");
        lava(x+7000, y, 130, 400);
        spike(x+7450, y, 5);
        lava(x+7750, y, 130, 400);
        sign(x+8300, y, poopSays[3]);
        lvlEnder(x+8800, y);
        ground(x+9000, y-380, 600, 400);
    };

    var poop4 = function(x, y, s) {
        boss1(x, y-10, s);
        for (var i = 0; i < into.length; i++) {
            if (into[i].t === "sign") {
                into[i].say = i % 2 ? "You smell that?\n\nThat's the first POOP GUARD." : poopSays[5];
            }
        }
    };

    var poop5 = function(x, y) {
        arrowSign(x+150, y);
        ground(x, y, 4400, 400);
        sign(x+360, y, poopSays[7]);
        boing(x+1000, y-35, 40);
        lava(x+1500, y, 130, 400);
        spike(x+1850, y, 4);
        checkpoint(x+2150, y);
        boing(x+2700, y-35, 40);
        lava(x+3000, y, 120, 400);
        spike(x+3300, y, 3);
        lvlEnder(x+3900, y);
    };

    var poop6 = function(x, y) {
        arrowSign(x+150, y);
        ground(x, y, 6000, 400);
        lava(x+400, y, 100, 400);
        lava(x+575, y, 100, 400);
        lava(x+750, y, 100, 400);
        lava(x+1020, y, 260, 400);
        trampoline(x+980, y, 120);
        lava(x+1400, y, 100, 400);

        spike(x+1700, y, 4);
        spike(x+1710, y-20, 3);
        spike(x+1720, y-40, 2);
        checkpoint(x+1900, y);
        spike(x+2100, y, 2);
        spike(x+2240, y, 2);
        spike(x+2380, y, 2);
        spike(x+2520, y, 2);
        spike(x+2660, y, 2);
        trampoline(x+2850, y, 120);
        lava(x+2930, y, 250, 400);
        lvlEnder(x+3500, y);
    };

    var poop7 = function(x, y) {
        arrowSign(x+150, y);
        ground(x, y, 4600, 400);
        conveyorbelt(x+250, y-29, 300, "right");
        spike(x+650, y, 4);
        spike(x+850, y, 5);
        lava(x+1050, y, 100, 250);
        spike(x+1275, y, 1);
        spike(x+1275, y-20, 1);
        spike(x+1275, y-40, 1);
        lava(x+1420, y, 100, 250);
        spike(x+1650, y, 5);
        checkpoint(x+1850, y);
        sign(x+1980, y, poopSays[8]);
        hyperbelt(x+2150, y-29, 400, "right");
        spike(x+2900, y, 6);
        conveyorbelt(x+3150, y-29, 300, "left");
        lava(x+3500, y, 120, 400);
        lvlEnder(x+4000, y);
    };

    var poop8 = function(x, y) {
        arrowSign(x+150, y);
        ground(x, y, 2600, 400);
        sign(x+360, y, "The second POOP GUARD lives here.\n\nIt's the smelliest spot in Area 2.");
        lava(x+600, y, 130, 400);
        spike(x+900, y, 4);
        checkpoint(x+1150, y);
        arena(x+1600, y, 80);
    };

    var poop9 = function(x, y) {
        arrowSign(x+150, y);
        ground(x, y, 4200, 400);
        trampoline(x+430, y, 120);
        lava(x+500, y, 260, 400);
        lava(x+900, y, 150, 400);
        lava(x+1160, y, 150, 400);
        trampoline(x+1500, y, 120);
        // the tower of crusty poop
        for (var i = 0; i < 10; i++) {
            spike(x+1640, y-20*i, 1);
        }
        checkpoint(x+1950, y);
        lava(x+2100, y, 100, 400);
        lava(x+2320, y, 100, 400);
        lava(x+2540, y, 100, 400);
        spike(x+2800, y, 5);
        zapp(x+3000+zLoc, y-55, 70);
        lvlEnder(x+3700, y);
    };

    var poop10 = function(x, y) {
        arrowSign(x+150, y);
        ground(x, y, 4000, 400);
        lava(x+400, y, 150, 400);
        spike(x+700, y, 5);
        spike(x+920, y, 5);
        spike(x+1140, y, 5);
        spike(x+1360, y, 5);
        checkpoint(x+1600, y);
        trampoline(x+1850, y, 120);
        spike(x+1920, y, 12);
        lava(x+2320, y, 100, 400);
        lava(x+2520, y, 100, 400);
        spike(x+2750, y, 5);
        spike(x+2980, y, 5);
        lvlEnder(x+3400, y);
    };

    var poop11 = function(x, y) {
        arrowSign(x+150, y);
        ground(x, y, 4200, 400);
        for (var i = 0; i < 8; i++) {
            lava(x+400+i*160, y, 100, 400);
        }
        checkpoint(x+1700, y);
        trampoline(x+1950, y, 120);
        spike(x+2020, y, 12);
        spike(x+2420, y, 5);
        spike(x+2650, y, 5);
        boing(x+2900, y-35, 40);
        lava(x+3050, y, 150, 400);
        lvlEnder(x+3600, y);
    };

    var poop12 = function(x, y) {
        arrowSign(x+150, y);
        ground(x, y, 3000, 400);
        sign(x+360, y, "THE POOP MASTER.\n\nHe made all of this.\nHe is proud of it.");
        lava(x+600, y, 140, 400);
        spike(x+900, y, 5);
        zapp(x+1100+zLoc, y-55, 70);
        checkpoint(x+1650, y);
        arena(x+2100, y, 80);
    };
    //]

    // The game itself [
    // Everything runs in steps of 1/60 of a second, like it did on Khan Academy. The screen
    // calls it as often as needed (see legacy.js), so it's the same speed everywhere.
    var SIZE = 30;
    var GRAVITY = 0.45;
    var HEALTH_STEPS = [100, 67, 42, 41, 0];
    var checkVouchers = [0, 1, 1, 2, 0, 2, 2, 3, 0, 3, 3, 4, 0, 4, 5, 5, 0];

    var lvls = [null, lvl1, lvl2, lvl3, boss1, lvl5, lvl6, lvl7, boss2, lvl9, lvl10, lvl11, boss3, lvl13, lvl14, lvl15, lvl16];
    var poops = [null, poop1, poop2, poop3, poop4, poop5, poop6, poop7, poop8, poop9, poop10, poop11, poop12];

    var isMoving = { zapp: true, boing: true, thorn: true, wall: true };
    var isSolid = { ground: true, belt: true, hyper: true };

    // reads a level into a list
    var load = function(num, poop) {
        var make = (poop ? poops : lvls)[num];
        var isBoss = num % 4 === 0;
        var y = !poop && num === 4 ? 370 : 380;
        var a = [];
        var b = [];
        // read twice: what moved with zLoc and thornX tells how far each enemy goes
        zLoc = 0;
        thornX = [0, 0, 0, 0];
        into = a;
        make(100, y, 400);
        zLoc = 1;
        thornX = [1, 1, 1, 1];
        into = b;
        make(100, y, 400);
        zLoc = 0;
        var L = { num: num, poop: !!poop, world: Math.ceil(num / 4), boss: isBoss, tower: isBoss && num < 13 && !(poop && num !== 4), all: a, solids: [], things: [], moving: [], left: 1e9, right: -1e9, low: -1e9, startX: 285, startY: 0 };
        for (var i = 0; i < a.length; i++) {
            var e = a[i];
            e.i = i;
            if (e.t === "zapp" || e.t === "thorn") {
                e.scale = b[i].x - e.x;
            }
            if (e.t === "ground") {
                L.left = Math.min(L.left, e.x);
                L.right = Math.max(L.right, e.x + e.w);
                L.low = Math.max(L.low, e.y);
            }
            if (isSolid[e.t]) {
                // (belts are drawn 5 above where they are)
                L.solids.push({ x: e.x, y: e.y, w: e.w, h: e.t === "ground" ? e.h : 29, e: e, belt: e.t !== "ground" });
            }
            if (isMoving[e.t]) {
                e.m = L.moving.length;
                L.moving.push(e);
            }
            else if (e.t !== "ground" && e.t !== "back" && e.t !== "arrow") {
                L.things.push(e);
            }
            if (e.t === "check") {
                L.checkX = e.x + 12;
                L.checkY = e.y;
            }
            if (e.t === "end") {
                L.endX = e.x;
                L.endY = e.y;
            }
            if (e.t === "arena") {
                L.arenaX = e.x;
                L.arenaY = e.y;
            }
        }
        if (!poop && num === 8) {
            L.startX = 100 - 400 * 5.6;
            L.startY = 380 - 400 * 1.4 - 300;
        }
        L.kill = L.tower ? L.low + 230 : 600; // (how low he can fall)
        L.back = L.endX !== undefined && L.endX < 0; // (X-2 goes left)
        return L;
    };

    // the platform where every boss battle is
    var arenaLevel = function(L) {
        var g = { t: "ground", x: 55, y: 330, w: 500, h: 133, i: 0 };
        return { num: L.num, poop: L.poop, world: L.world, boss: true, battle: true, all: [g], solids: [{ x: g.x, y: g.y, w: g.w, h: g.h, e: g }], things: [], moving: [], left: 55, right: 555, low: 330, startX: 285, startY: 40, kill: 600 };
    };

    var newMoving = function(L) {
        return L.moving.map(function(e) {
            if (e.t === "zapp") {
                return { x: 0, way: 1, time: 300 };
            }
            if (e.t === "thorn") {
                return { x: 0 };
            }
            if (e.t === "wall") {
                return { w: 0, on: false };
            }
            return { x: 0, y: 0, jump: false, can: true, h: 10, frames: 0, gone: false };
        });
    };

    // a game: what level it is, where Dash is, and where everything that moves is
    var start = function(num, poop, seed) {
        var L = load(num, poop);
        var G = { L: L, tower: L, moving: null, check: false, lives: 10, seed: seed || Math.floor(Math.random() * 1e9), events: [], fight: null, end: 0, won: false, over: false, frames: 0, deaths: 0 };
        spawn(G);
        return G;
    };

    var rnd = function(G, a, b) {
        G.seed = (G.seed * 1103515245 + 12345) % 2147483648;
        return a + G.seed / 2147483648 * (b - a);
    };

    // puts Dash at the start (or at the checkpoint)
    var spawn = function(G) {
        var L = G.L;
        var atCheck = G.check && L.checkX !== undefined;
        G.p = {
            x: atCheck ? L.checkX : L.startX, y: atCheck ? L.checkY - 230 : L.startY,
            speed: 0, accel: 0, vy: 0, vx: 0, on: false, air: 0, belt: 0, lava: false,
            health: 100, step: 0, tick: 0, time: 100, ko: false, para: 0, safe: 0, frozen: 0, thorn: 0,
            dir: "none", face: "norm", roll: 0, launch: null, hurt: 0
        };
        G.moving = newMoving(L);
        G.end = 0;
        if (L.battle) {
            G.fight = newFight(G);
        }
    };

    // every way to lose health goes through here
    var hurt = function(G, amount, why) {
        var p = G.p;
        if (p.ko || G.end || G.won) {
            return;
        }
        if (G.L.poop) {
            // Dash Brainrot: 100, 67, 42, 41, 0, one step a tick
            if (p.tick <= 0) {
                p.tick = 36;
                p.step++;
                p.health = HEALTH_STEPS[Math.min(4, p.step)];
                G.events.push({ t: "tick", why: why });
            }
            return;
        }
        p.health = Math.max(0, p.health - amount);
        p.hurt = 6;
    };

    // does he touch the box?
    var touch = function(p, x, y, w, h) {
        return p.x + SIZE > x && p.x < x + w && p.y + SIZE > y && p.y < y + h;
    };

    // Moving, with walls and floors as plain boxes [
    var canFit = function(L, x, y) {
        for (var i = 0; i < L.solids.length; i++) {
            var s = L.solids[i];
            if (x + SIZE > s.x + 0.01 && x < s.x + s.w - 0.01 && y + SIZE > s.y + 0.01 && y < s.y + s.h - 0.01) {
                return false;
            }
        }
        return true;
    };
    var moveX = function(L, p, dx) {
        if (!dx) {
            return;
        }
        p.x += dx;
        for (var i = 0; i < L.solids.length; i++) {
            var s = L.solids[i];
            if (p.x + SIZE <= s.x || p.x >= s.x + s.w || p.y + SIZE <= s.y + 0.01 || p.y >= s.y + s.h) {
                continue;
            }
            // belts and small lips are stepped onto, so nothing catches his feet
            var up = p.y + SIZE - s.y;
            if (up <= (s.belt ? 34 : 9) && p.vy >= -0.5 && canFit(L, p.x, s.y - SIZE)) {
                p.y = s.y - SIZE;
                p.vy = 0;
                p.on = true;
                continue;
            }
            p.x = dx > 0 ? s.x - SIZE : s.x + s.w;
            p.accel = 0;
        }
    };
    var moveY = function(L, p, dy) {
        var feet = p.y + SIZE;
        var head = p.y;
        p.y += dy;
        p.on = false;
        p.belt = 0;
        for (var i = 0; i < L.solids.length; i++) {
            var s = L.solids[i];
            if (p.x + SIZE <= s.x || p.x >= s.x + s.w) {
                continue;
            }
            if (dy >= 0 && feet <= s.y + 0.01 && p.y + SIZE >= s.y) {
                p.y = s.y - SIZE;
                p.vy = 0;
                p.on = true;
            }
            else if (dy < 0 && head >= s.y + s.h - 0.01 && p.y < s.y + s.h) {
                p.y = s.y + s.h;
                p.vy = 0;
                head = p.y;
            }
        }
        if (p.on) {
            for (i = 0; i < L.solids.length; i++) {
                var b = L.solids[i];
                if (b.belt && p.x + SIZE > b.x - 4 && p.x < b.x + b.w + 4 && Math.abs(p.y + SIZE - b.y) < 0.5) {
                    p.belt = b.e.push;
                    p.onBelt = b.e.t;
                }
            }
        }
    };
    //]

    // the highest floor under a spot
    var floorAt = function(L, x, y) {
        var best = Infinity;
        for (var i = 0; i < L.solids.length; i++) {
            var s = L.solids[i];
            if (x > s.x && x < s.x + s.w && s.y >= y - 12 && s.y < best) {
                best = s.y;
            }
        }
        return best;
    };

    // Enemies [
    var moveEnemy = function(G, e, m) {
        var p = G.p;
        var mid = p.x + SIZE / 2;
        if (e.t === "zapp") {
            m.x += m.way;
            m.time--;
            if (m.time <= 0) {
                m.way = -m.way;
                m.time = 300;
            }
            var zx = e.x + m.x * (e.scale || 1);
            if (!p.para && !p.safe && !G.end && touch(p, zx + 4, e.y, e.s - 8, e.s * 0.85)) {
                p.para = 180;
                hurt(G, e.s === 100 ? 30 : 15, "zapp");
                G.events.push({ t: "zapp" });
            }
        }
        else if (e.t === "thorn") {
            if (p.x + SIZE >= e.l && p.x <= e.r) {
                var at = e.x + m.x * e.scale;
                if (p.x + SIZE < at + 3) {
                    m.x -= 2.7;
                }
                if (p.x + SIZE > at + 40) {
                    m.x += 2.7;
                }
                m.x = Math.max((e.l - e.x) / e.scale, Math.min((e.r - e.x) / e.scale, m.x));
            }
            if (p.thorn <= 0 && touch(p, e.x + m.x * e.scale - 7, e.y - 18, 34, 18)) {
                p.thorn = 14;
                p.vy = -12;
                p.on = false;
                hurt(G, 20, "thorn");
                G.events.push({ t: "spike" });
            }
        }
        else if (e.t === "wall") {
            // (it used to be faster than Dash could ever run)
            if (mid > e.x + 50) {
                m.on = true;
            }
            if (m.on && m.w < e.x2 - e.x) {
                m.w = Math.min(e.x2 - e.x, m.w + 3.6);
            }
            if (m.on && mid > e.x && mid < e.x + m.w) {
                hurt(G, 2, "glitch");
            }
        }
        else if (!m.gone) {
            // a BOING: jumps up, hangs over you, and lands on you
            var bx = e.x + m.x;
            var by = e.y + m.y;
            var near = p.x + SIZE >= bx - 200 && p.x <= bx + 200;
            var feet = e.s / 1.05;
            if (near && !m.jump && m.can && Math.abs(p.y - by) < 450) {
                m.jump = true;
                m.can = false;
                m.h = 10;
                m.frames = 0;
                G.events.push({ t: "boing", x: bx });
            }
            if (!near) {
                m.can = true;
            }
            if (m.jump) {
                m.y -= m.h;
                m.h -= 0.35;
                m.frames++;
                if (m.h <= 0 && m.frames <= 120) {
                    m.h = 0;
                }
                if (m.h > -11 && m.frames <= 110) {
                    var fast = 3.5 + (e.s === 60 ? 1 : 0);
                    if (p.x + SIZE < bx + 12) {
                        m.x -= fast - Math.min(0, p.accel);
                    }
                    if (p.x + SIZE > bx + 18) {
                        m.x += fast + Math.max(0, p.accel);
                    }
                }
                if (m.h < 0) {
                    var floor = floorAt(G.L, e.x + m.x, e.y + m.y + feet + m.h);
                    if (e.y + m.y + feet >= floor) {
                        m.y = floor - feet - e.y;
                        m.jump = false;
                    }
                }
                if (e.y + m.y > G.L.kill + 200) {
                    m.gone = true;
                }
            }
            if (!G.end && touch(p, e.x + m.x - e.s * 0.2, e.y + m.y - e.s * 0.3, e.s * 0.4, e.s * 0.3 + feet)) {
                hurt(G, e.s === 60 ? 6 : 3, "boing");
            }
        }
    };
    //]

    // Everything else in the level [
    var touchThing = function(G, e) {
        var p = G.p;
        var feet = p.y + SIZE;
        var over = function(x, w) {
            return p.x + SIZE > x && p.x < x + w;
        };
        if (e.t === "lava") {
            if (over(e.x, e.w) && feet >= e.y && feet <= e.y + e.h) {
                p.lava = true;
                hurt(G, 1.5, "lava");
            }
        }
        else if (e.t === "poison") {
            if (over(e.x, e.w) && feet >= e.y && feet <= e.y + e.h) {
                p.lava = true;
                hurt(G, 100, "poison");
            }
        }
        else if (e.t === "spike") {
            if (over(e.x + 3, e.w - 6) && feet >= e.y - 19 && feet <= e.y + 1) {
                hurt(G, p.health <= 25 ? 100 : 8 + 3/9, "spike");
                p.vy = -12;
                p.on = false;
                G.events.push({ t: "spike" });
            }
        }
        else if (e.t === "trampoline") {
            if (p.vy >= 0 && over(e.x - 30, e.w - 20) && feet >= e.y - 20 && feet <= e.y + Math.max(8, p.vy)) {
                p.y = e.y - 20 - SIZE;
                p.vy = G.L.tower ? -25 : -17;
                p.on = false;
                p.air = 9;
                G.events.push({ t: "trampoline", i: e.i });
            }
        }
        else if (e.t === "glitch") {
            if (over(e.x + 15, e.w - 30)) {
                p.glitch = true;
                hurt(G, 0.1, "glitch");
            }
        }
        else if (e.t === "check") {
            if (!G.check && over(e.x, 50) && feet >= e.y - 70 && feet <= e.y + 5) {
                G.check = true;
                p.health = 100;
                p.step = 0;
                G.events.push({ t: "check" });
            }
        }
        else if (e.t === "end") {
            if (!G.end && over(e.x - 11, 142) && feet >= e.y - 1 && feet <= e.y + 12) {
                G.end = 1;
                G.events.push({ t: "end" });
            }
        }
        else if (e.t === "launcher") {
            if (!p.launch && over(e.x, e.s) && feet >= e.y && feet <= e.y + e.s / 6 + 4) {
                p.launch = { x: e.x + e.s / 2.25 - SIZE / 2, toX: e.toX - 15, toY: e.toY - 40, go: 0 };
            }
        }
        else if (e.t === "arena") {
            if (!G.toFight && over(e.x, e.w) && feet >= e.y - 5 && feet <= e.y + 5) {
                G.toFight = 1;
                G.events.push({ t: "arena" });
            }
        }
    };
    //]

    // which way he looks: his keys first, and up or down whenever he's in the air
    var look = function(p, left, right) {
        var side = left && !right ? "left" : right && !left ? "right" : "";
        var way = p.on ? "" : p.vy < -3 ? "up" : p.vy > 1 ? "down" : "";
        p.dir = way && side ? way + "-" + side : way || side || "none";
        p.face = Math.abs(p.accel) >= 1.5 || p.onBelt === "hyper" && p.belt ? "open" : "norm";
    };

    // onto the platform with the boss
    var toBattle = function(G) {
        G.toFight = 0;
        G.L = arenaLevel(G.tower);
        spawn(G);
        G.events.push({ t: "fight" });
    };

    // one step (1/60 s). keys: { l, r, u }
    var step = function(G, keys) {
        var L = G.L;
        var p = G.p;
        var i;
        G.frames++;
        if (G.won || G.over) {
            return;
        }
        if (p.ko) {
            return;
        }
        if (p.launch) {
            return launchStep(G);
        }
        if (G.end) {
            return endStep(G);
        }
        p.time--;
        p.tick--;
        p.thorn--;
        if (p.safe > 0) {
            p.safe--;
        }
        if (p.hurt > 0) {
            p.hurt--;
        }
        if (p.para > 0) {
            p.para--;
            if (p.para === 0) {
                p.safe = 60;
            }
        }
        if (p.frozen > 0) {
            p.frozen--;
        }
        var stuck = p.para > 0 || p.frozen > 0 || p.time > -10 || (G.fight && G.fight.cycle === "end");
        var left = !!keys.l && !stuck;
        var right = !!keys.r && !stuck;

        // Moving: 3 right away, and up to 1.5 more
        p.speed = 0;
        if (left && right || stuck) {
            p.accel = 0;
        }
        else if (left) {
            p.speed = -3;
            p.accel = Math.max(-1.5, p.accel - 0.125);
        }
        else if (right) {
            p.speed = 3;
            p.accel = Math.min(1.5, p.accel + 0.125);
        }
        else if (p.accel) {
            p.accel = p.accel > 0 ? Math.max(0, p.accel - 0.125) : Math.min(0, p.accel + 0.125);
        }
        p.vx = p.speed + p.accel + p.belt;
        p.roll += p.speed * 0.5 + p.accel * 2;
        moveX(L, p, p.vx);

        // Jumping
        p.air = p.on ? 0 : p.air + 1;
        if (keys.u && !stuck && p.time <= -30 && !p.lava && p.air <= 5 && p.vy >= 0) {
            p.vy = -10;
            p.air = 9;
            p.on = false;
            G.events.push({ t: "jump" });
        }
        p.vy += GRAVITY;
        moveY(L, p, p.vy);

        // Touching
        p.lava = false;
        p.glitch = false;
        for (i = 0; i < L.things.length; i++) {
            var e = L.things[i];
            // (only what's close)
            if (e.x - 200 < p.x && e.x + (e.w || 200) + 200 > p.x) {
                touchThing(G, e);
            }
        }
        for (i = 0; i < L.moving.length; i++) {
            moveEnemy(G, L.moving[i], G.moving[i]);
        }
        if (G.fight) {
            fightStep(G);
        }
        look(p, left, right);

        // Up to the boss
        if (G.toFight) {
            G.toFight++;
            if (G.toFight > 40) {
                toBattle(G);
                p = G.p;
            }
        }

        // Dying
        if (p.time > 0) {
            p.health = 100;
        }
        if (p.y > G.L.kill) {
            p.health = 0;
        }
        if (p.health <= 0 && !G.won && !(G.fight && G.fight.cycle === "end")) {
            p.health = 0;
            p.ko = true;
            p.para = 0;
            p.frozen = 0;
            G.lives--;
            G.deaths++;
            G.over = G.lives <= 0;
            G.events.push({ t: "die" });
        }
    };

    // the launcher walks him to its middle, then flies him over
    var launchStep = function(G) {
        var p = G.p;
        var l = p.launch;
        p.accel = p.speed = p.belt = p.vx = 0;
        if (!l.go) {
            var off = l.x - p.x;
            p.dir = off > 1 ? "right" : off < -1 ? "left" : "none";
            p.x += Math.max(-1, Math.min(1, off));
            if (Math.abs(off) <= 1) {
                l.go = 1;
                l.fromX = p.x;
                l.fromY = p.y;
                l.time = Math.max(40, Math.max(Math.abs(l.toX - l.fromX), Math.abs(l.toY - l.fromY)) / 12);
                G.events.push({ t: "launch" });
            }
            return;
        }
        var k = Math.min(1, l.go / l.time);
        p.x = l.fromX + (l.toX - l.fromX) * k;
        p.y = l.fromY + (l.toY - l.fromY) * k - Math.sin(k * Math.PI) * 180;
        p.dir = k < 0.5 ? "up" : "down";
        l.go++;
        if (k >= 1) {
            p.launch = null;
            p.vy = 0;
            p.air = 9;
        }
    };

    // on the teleporter: he walks to its middle, looks up, and leaves
    var endStep = function(G) {
        var p = G.p;
        var off = G.L.endX + 50 - p.x;
        p.accel = p.speed = p.belt = 0;
        if (Math.abs(off) > 1 && G.end === 1) {
            p.x += off > 0 ? 1 : -1;
            p.dir = off > 0 ? "right" : "left";
            p.vy += GRAVITY;
            moveY(G.L, p, p.vy);
            return;
        }
        G.end++;
        p.dir = G.end < 60 ? "none" : G.end < 150 ? "up-left" : "up";
        p.face = "norm";
        if (G.end >= 190) {
            p.y -= 7;
        }
        else {
            p.vy += GRAVITY;
            moveY(G.L, p, p.vy);
        }
        if (G.end >= 250) {
            G.won = true;
            G.events.push({ t: "won" });
        }
    };

    // after "You Died !"
    var respawn = function(G) {
        if (!G.over) {
            spawn(G);
        }
    };
    //]

    // Boss battles [
    // The boss hops around, attacks from an edge, and then gets tired and see-through: run
    // into him then. Three hits. (1 photon rays, 2 the dive, 3 bombs, 4 icicles)
    var spots = [60, 180, 280, 370, 460];
    var attacksOf = [null, [1, 2, 3], [2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4]];
    var shots = [[0, 0], [110, 20], [140, -10], [260, -40], [350, 10], [450, -40], [550, 20], [650, 20]];

    var newFight = function(G) {
        var list = attacksOf[G.L.world].slice(0);
        var order = [];
        while (list.length) {
            order.push(list.splice(Math.floor(rnd(G, 0, list.length)), 1)[0]);
        }
        return { cycle: "moving", x: 460, y: 200, vy: 0, place: 4, to: 0, hop: 0, runs: Math.floor(rnd(G, 0, 3)), run: false, wave: 1, life: 3, order: order, at: 0, second: false, dir: "straight", time: 0, shotX: 0, gone: {}, bombs: [], bombWave: 0, way: 1, hit: 0, tired: 0 };
    };
    var nextHop = function(G, F) {
        do {
            F.to = Math.floor(rnd(G, 0, 5));
        } while (F.to === F.place || Math.abs(F.to - F.place) > 3);
        F.run = F.hop === F.runs;
        F.moving = true;
        if (!F.run) {
            F.vy = -(Math.abs(F.to - F.place) + 3);
        }
    };
    var endAttack = function(F) {
        F.at = (F.at + 1) % F.order.length;
        F.time = 0;
        F.bombs = [];
        F.bombWave = 0;
        F.gone = {};
        if (F.wave === 3 && !F.second) {
            // the last wave has two attacks in a row
            F.second = true;
            F.cycle = "moving";
            F.hop = 3;
        }
        else {
            F.second = false;
            F.cycle = "vulnerable";
            F.tired = 0;
        }
    };
    var bossFall = function(F) {
        F.vy += GRAVITY / 3;
        F.y = Math.min(280, F.y + F.vy);
        if (F.y >= 280 && F.vy > 0) {
            F.vy = 0;
        }
    };
    var fightStep = function(G) {
        var F = G.fight;
        var p = G.p;
        var world = G.L.world;
        F.frames = (F.frames || 0) + 1;
        if (p.time > -10) {
            bossFall(F);
            return;
        }
        var onBoss = touch(p, F.x, F.y, 60, 50);

        if (F.cycle === "moving") {
            if (F.hop < 3) {
                if (!F.moving) {
                    nextHop(G, F);
                }
                var goal = spots[F.to];
                var fast = F.run ? 2 : 1.75;
                F.dir = goal > F.x ? "right" : "left";
                F.x += Math.max(-fast, Math.min(fast, goal - F.x));
                bossFall(F);
                if (F.y >= 280 && !F.run && Math.abs(F.x - goal) > 2) {
                    F.vy = -(Math.abs(F.to - F.place) + 3);
                }
                if (F.x === goal && F.y >= 280) {
                    F.place = F.to;
                    F.moving = false;
                    F.hop++;
                }
            }
            else {
                // to the closest edge
                var edge = F.x > 260 ? 495 : 55;
                bossFall(F);
                F.dir = edge > F.x ? "right" : "left";
                F.x += Math.max(-3, Math.min(3, edge - F.x));
                if (F.x === edge && F.y >= 280) {
                    F.cycle = "attacking";
                    F.way = edge > 260 ? -1 : 1;
                    F.shotX = edge > 260 ? 600 : -600;
                    F.time = 0;
                    F.gone = {};
                    F.bombs = [];
                    G.events.push({ t: "attack", kind: F.order[F.at] });
                }
            }
        }
        else if (F.cycle === "attacking") {
            var kind = F.order[F.at];
            F.time++;
            if (kind === 1 || kind === 4) {
                F.dir = F.way < 0 ? "left" : "right";
                F.shotX += F.way * 2;
                for (var i = 0; i < shots.length; i++) {
                    var sx = shotAt(F, i);
                    var sy = 290 + shots[i][1];
                    if (!F.gone[i] && shotShows(F, sx) && touch(p, sx, sy, 30, 15)) {
                        F.gone[i] = true;
                        if (kind === 4) {
                            hurt(G, 5 + world * 2, "ice");
                            p.frozen = 100;
                            G.events.push({ t: "freeze" });
                        }
                        else {
                            hurt(G, 6 + world * 4, "ray");
                            G.events.push({ t: "ray" });
                        }
                    }
                }
                if (F.shotX * F.way >= 700) {
                    endAttack(F);
                }
            }
            else if (kind === 2) {
                if (F.time <= 180) {
                    F.y = Math.max(175, F.y - 5);
                    F.dir = "straight";
                    F.aimX = p.x + 15;
                    if (F.time === 180) {
                        F.diveX = Math.max(55, Math.min(495, p.x - 15));
                        F.fromX = F.x;
                        G.events.push({ t: "dive" });
                    }
                }
                else {
                    var k = Math.min(1, (F.time - 180) / (48 / world + 8));
                    F.x = F.fromX + (F.diveX - F.fromX) * k;
                    F.y = 175 + 105 * k;
                    if (onBoss && !F.gone.dive && F.time < 225) {
                        F.gone.dive = true;
                        hurt(G, 20, "dive");
                        p.vy = -7;
                    }
                }
                if (F.time > 260) {
                    endAttack(F);
                }
            }
            else {
                // bombs: two at a time
                F.y = Math.max(170, F.y - 2);
                F.x += F.way * 1.75;
                if (F.x >= 480) {
                    F.way = -1;
                }
                if (F.x <= 60) {
                    F.way = 1;
                }
                F.dir = F.way < 0 ? "left" : "right";
                if (F.time % 100 === 60 && F.bombWave < 3 + (world > 1 ? 1 : 0)) {
                    F.bombWave++;
                    for (var b = 0; b < 2; b++) {
                        var tx = b === 0 && world > 1 ? Math.max(80, Math.min(530, p.x + 15 + rnd(G, -30, 30))) : rnd(G, 80, 530);
                        F.bombs.push({ x: F.x + 30, y: F.y, vx: (tx - F.x - 30) / 52, vy: -9.4, size: 0, hit: false });
                    }
                }
                for (b = 0; b < F.bombs.length; b++) {
                    var B = F.bombs[b];
                    if (B.y < 330) {
                        B.vy += 0.5;
                        B.x += B.vx;
                        B.y = Math.min(330, B.y + B.vy);
                        if (B.y >= 330) {
                            G.events.push({ t: "bomb" });
                        }
                    }
                    else if (B.size <= 100) {
                        B.size += 5;
                        if (!B.hit && touch(p, B.x - B.size / 2 + 4, B.y - B.size / 2, B.size - 8, B.size)) {
                            B.hit = true;
                            hurt(G, 12 + 4 * world, "bomb");
                        }
                    }
                }
                if (F.time > 100 * (4 + (world > 1 ? 1 : 0))) {
                    endAttack(F);
                }
            }
        }
        else if (F.cycle === "vulnerable") {
            F.dir = "straight";
            bossFall(F);
            if (F.hit) {
                F.hit++;
                if (F.y >= 280 && F.hit > 8) {
                    F.hit = 0;
                    F.wave++;
                    F.hop = 0;
                    F.moving = false;
                    F.runs = Math.floor(rnd(G, 0, 3));
                    F.place = nearest(F.x);
                    F.cycle = F.life <= 0 ? "end" : "moving";
                    F.time = 0;
                    if (F.life <= 0) {
                        G.events.push({ t: "bossDown" });
                    }
                }
            }
            else if (onBoss && F.y >= 270) {
                F.hit = 1;
                F.life--;
                F.vy = -6;
                p.vy = -7;
                G.events.push({ t: "bossHit" });
            }
            else {
                F.tired++;
                if (F.tired >= 240) {
                    F.cycle = "moving";
                    F.hop = 0;
                    F.moving = false;
                    F.place = nearest(F.x);
                }
            }
        }
        else if (F.cycle === "end") {
            F.time++;
            F.dir = "straight";
            if (F.time > 60) {
                F.y -= F.time > 120 ? 5 : 0.5;
            }
            if (F.time >= 420) {
                G.won = true;
                G.events.push({ t: "won" });
            }
        }
        // running into him any other time hurts
        if (onBoss && (F.cycle === "moving" || F.cycle === "attacking" && kind !== 2)) {
            hurt(G, 1, "boss");
        }
    };
    var nearest = function(x) {
        var best = 0;
        for (var i = 1; i < 5; i++) {
            if (Math.abs(spots[i] - x) < Math.abs(spots[best] - x)) {
                best = i;
            }
        }
        return best;
    };
    // (the shots only show once they're out of his hands)
    var shotAt = function(F, i) {
        return F.way < 0 ? F.shotX + shots[i][0] : F.shotX - shots[i][0] + 570;
    };
    var shotShows = function(F, x) {
        return F.way < 0 ? x < F.x : x > F.x + 40;
    };
    //]

    var Core = {
        SIZE: SIZE, load: load, start: start, step: step, respawn: respawn, toBattle: toBattle, vouchers: checkVouchers, shots: shots, shotAt: shotAt, shotShows: shotShows,
        levels: 16, poopLevels: 12, HEALTH_STEPS: HEALTH_STEPS
    };
    if (typeof module !== "undefined" && module.exports) {
        module.exports = Core;
    }
    else {
        window.DashLegacyCore = Core;
    }
}());
