/* Watercolor atlas sprites. Coordinates are trimmed to transparent silhouettes.
   No scene state lives here; authored movement uses the original controllers. */
const PaintedArt=(()=>{
 const rects={
 "carousel-base": [
  "painted-parkstreet",
  19,
  98,
  230,
  124
 ],
 "carousel-horse": [
  "painted-parkstreet",
  294,
  18,
  179,
  222
 ],
 "wheel-rim": [
  "painted-parkstreet",
  532,
  26,
  213,
  209
 ],
 "wheel-cabin": [
  "painted-parkstreet",
  817,
  18,
  158,
  218
 ],
 "wheel-support": [
  "painted-parkstreet",
  13,
  278,
  238,
  213
 ],
 "balloon-red": [
  "painted-parkstreet",
  305,
  277,
  159,
  216
 ],
 "kiosk": [
  "painted-parkstreet",
  552,
  263,
  183,
  239
 ],
 "watering-can": [
  "painted-parkstreet",
  773,
  297,
  237,
  188
 ],
 "butterfly": [
  "painted-parkstreet",
  17,
  565,
  231,
  150
 ],
 "water-drop": [
  "painted-parkstreet",
  332,
  548,
  108,
  169
 ],
 "flowers": [
  "painted-parkstreet",
  545,
  532,
  195,
  202
 ],
 "leaf": [
  "painted-parkstreet",
  803,
  537,
  186,
  201
 ],
 "apple": [
  "painted-parkstreet",
  33,
  779,
  194,
  212
 ],
 "passer-one": [
  "painted-parkstreet",
  307,
  771,
  155,
  232
 ],
 "passer-two": [
  "painted-parkstreet",
  565,
  773,
  157,
  229
 ],
 "sign-ornate": [
  "painted-parkstreet",
  780,
  798,
  230,
  176
 ],
 "planter": [
  "painted-streettheatre",
  16,
  73,
  226,
  139
 ],
 "bread-table": [
  "painted-streettheatre",
  280,
  57,
  211,
  164
 ],
 "loaf": [
  "painted-streettheatre",
  557,
  81,
  165,
  112
 ],
 "door-frame": [
  "painted-streettheatre",
  810,
  20,
  173,
  219
 ],
 "door": [
  "painted-streettheatre",
  63,
  273,
  130,
  224
 ],
 "cafe-table": [
  "painted-streettheatre",
  298,
  296,
  173,
  190
 ],
 "cup": [
  "painted-streettheatre",
  558,
  316,
  172,
  135
 ],
 "mat-flat": [
  "painted-streettheatre",
  788,
  325,
  217,
  115
 ],
 "mat-roll": [
  "painted-streettheatre",
  26,
  589,
  207,
  99
 ],
 "counter": [
  "painted-streettheatre",
  270,
  558,
  229,
  158
 ],
 "jar": [
  "painted-streettheatre",
  558,
  541,
  164,
  188
 ],
 "coin-round": [
  "painted-streettheatre",
  813,
  547,
  165,
  172
 ],
 "coin-square": [
  "painted-streettheatre",
  44,
  811,
  167,
  160
 ],
 "orchestra-platform": [
  "painted-streettheatre",
  260,
  852,
  248,
  107
 ],
 "curtain": [
  "painted-streettheatre",
  557,
  783,
  165,
  222
 ],
 "theatre-poster-art": [
  "painted-streettheatre",
  797,
  782,
  193,
  221
 ],
 "violin": [
  "painted-theatrecraft",
  38,
  12,
  199,
  239
 ],
 "clarinet": [
  "painted-theatrecraft",
  295,
  5,
  180,
  251
 ],
 "drum": [
  "painted-theatrecraft",
  533,
  42,
  208,
  182
 ],
 "puppet-bear": [
  "painted-theatrecraft",
  804,
  6,
  193,
  247
 ],
 "puppet-hare": [
  "painted-theatrecraft",
  37,
  263,
  198,
  245
 ],
 "balloon-stripe": [
  "painted-theatrecraft",
  311,
  266,
  146,
  242
 ],
 "balloon-dot": [
  "painted-theatrecraft",
  562,
  265,
  150,
  242
 ],
 "balloon-chevron": [
  "painted-theatrecraft",
  822,
  266,
  148,
  242
 ],
 "pigeon-up": [
  "painted-theatrecraft",
  22,
  534,
  215,
  211
 ],
 "pigeon-level": [
  "painted-theatrecraft",
  260,
  573,
  248,
  142
 ],
 "pigeon-down": [
  "painted-theatrecraft",
  525,
  571,
  229,
  157
 ],
 "camera-tripod": [
  "painted-theatrecraft",
  806,
  512,
  185,
  249
 ],
 "motif-ring": [
  "painted-theatrecraft",
  13,
  784,
  227,
  226
 ],
 "motif-triangle": [
  "painted-theatrecraft",
  265,
  855,
  235,
  93
 ],
 "motif-zigzag": [
  "painted-theatrecraft",
  520,
  855,
  241,
  74
 ],
 "brush": [
  "painted-theatrecraft",
  875,
  774,
  42,
  240
 ],
 "ruler": [
  "painted-extra",
  27,
  116,
  226,
  50
 ],
 "sign-post": [
  "painted-extra",
  349,
  23,
  75,
  217
 ],
 "flowerbed": [
  "painted-extra",
  525,
  83,
  220,
  114
 ],
 "sample-tile": [
  "painted-extra",
  791,
  66,
  200,
  140
 ],
 "tag-stripe": [
  "painted-extra",
  42,
  315,
  180,
  136
 ],
 "tag-dot": [
  "painted-extra",
  287,
  316,
  193,
  133
 ],
 "tag-chevron": [
  "painted-extra",
  536,
  316,
  206,
  136
 ],
 "balloon-stand": [
  "painted-extra",
  836,
  266,
  108,
  236
 ],
 "poster-cover": [
  "painted-extra",
  54,
  522,
  163,
  218
 ],
 "book": [
  "painted-extra",
  298,
  550,
  177,
  175
 ],
 "sign-board": [
  "painted-extra",
  516,
  556,
  234,
  143
 ],
 "home-mat": [
  "painted-extra",
  772,
  565,
  228,
  140
 ],
 "minute-hand": [
  "painted-extra",
  117,
  780,
  38,
  208
 ],
 "hour-hand": [
  "painted-extra",
  345,
  781,
  76,
  210
 ],
 "motif-flower": [
  "painted-extra",
  545,
  804,
  223,
  164
 ],
 "stage-interior": [
  "painted-extra",
  768,
  804,
  239,
  164
 ],
 "terrain-stone": [
  "painted-ground",
  2,
  2,
  508,
  508
 ],
 "terrain-apron": [
  "painted-ground",
  514,
  2,
  508,
  508
 ],
 "terrain-grass": [
  "painted-ground",
  2,
  514,
  508,
  508
 ],
 "terrain-gravel": [
  "painted-ground",
  514,
  514,
  508,
  508
 ]
};
 const cache=new Map();
 function entry(name){const v=rects[name];if(!v)throw Error('Missing painted sprite: '+name);return v}
 function box(g,name,x,y,w,h){const [sheet,sx,sy,sw,sh]=entry(name);g.drawImage(images[sheet],sx,sy,sw,sh,x,y,w,h)}
 function size(name,w,h){const [,,,sw,sh]=entry(name),k=Math.min(w/sw,h/sh);return [sw*k,sh*k]}
 function fit(g,name,x,y,w,h){const [dw,dh]=size(name,w,h);box(g,name,x+(w-dw)/2,y+(h-dh)/2,dw,dh)}
 function bottom(g,name,x,y,w,h){const [dw,dh]=size(name,w,h);box(g,name,x-dw/2,y-dh,dw,dh)}
 function center(g,name,x,y,w,h){fit(g,name,x-w/2,y-h/2,w,h)}
 function tinted(g,name,x,y,w,h,color){let key=name+'|'+color,im=cache.get(key);if(!im){const [sheet,sx,sy,sw,sh]=entry(name);im=canvas(sw,sh);const q=im.getContext('2d');q.drawImage(images[sheet],sx,sy,sw,sh,0,0,sw,sh);q.globalCompositeOperation='source-atop';q.globalAlpha=.52;q.fillStyle=color;q.fillRect(0,0,sw,sh);q.globalAlpha=1;cache.set(key,im)}const k=Math.min(w/im.width,h/im.height),dw=im.width*k,dh=im.height*k;g.drawImage(im,x-dw/2,y-dh/2,dw,dh)}
 const materials=new Map(),patterns=new WeakMap();
 // The texture phase is shared globally. Mirroring each half at tile edges
 // avoids the hard joins of a repeated painted scan, without adding geometry.
 function material(g,name,scale=360){const key=name+'|'+scale;let tile=materials.get(key);if(!tile){tile=canvas(scale*2,scale*2);const q=tile.getContext('2d');const [sheet,sx,sy,sw,sh]=entry(name);for(let row=0;row<2;row++)for(let col=0;col<2;col++){q.save();q.translate((col?2:0)*scale,(row?2:0)*scale);q.scale(col?-1:1,row?-1:1);q.drawImage(images[sheet],sx,sy,sw,sh,0,0,scale,scale);q.restore()}materials.set(key,tile)}let byContext=patterns.get(g);if(!byContext){byContext=new Map();patterns.set(g,byContext)}if(!byContext.has(key))byContext.set(key,g.createPattern(tile,'repeat'));return byContext.get(key)}
 return {box,fit,bottom,center,tinted,material,entry};
})();
