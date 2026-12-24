// 30 levels. [ferries, on screen, speed, width, spare blobs, extras]
// extras: seats, rocks [y,sway,speed,size], pads [x,y,width,sway,speed], wind, gust, stop, portals [x1,y1,x2,y2], tip
(function(root){
const L=[
 [2,1,30,112,8,{tip:"Pull back, aim, let go"}],
 [3,1,45,104,8,{rocks:[[330,85,.8,17]],tip:"Bounce off the rock or a wall for a free blob"}],
 [3,2,45,100,8,{pads:[[180,430,84,60,.6]],tip:"Match colors. Tap the small blob to swap"}],
 [4,2,55,98,8,{portals:[70,420,290,200],tip:"In one ring, out the other"}],
 [4,2,55,98,8,{rocks:[[330,80,.8,17]],tip:"3 in a row wins a blob too"}],
 [4,2,60,94,8,{pads:[[180,430,84,70,.6]],tip:"The leaf bounces you back up"}],
 [3,2,55,122,8,{seats:3,tip:"Big ferries hold three"}],
 [4,2,65,92,8,{rocks:[[350,95,.9,18]],pads:[[90,440,76,0,0]]}],
 [5,3,55,90,9,{tip:"Three ferries now"}],
 [5,3,62,90,9,{rocks:[[300,100,.9,19]],pads:[[180,445,76,90,.7]],tip:"Last one on Sprout Island"}],
 [3,2,50,98,8,{wind:80,tip:"Wind pushes you right"}],
 [4,2,55,96,8,{wind:-110,tip:"Now it blows left"}],
 [4,2,80,94,8,{stop:1,tip:"These ferries stop and go"}],
 [4,2,60,92,8,{wind:110,rocks:[[340,90,.8,18]]}],
 [4,2,55,94,9,{gust:150,tip:"The wind keeps changing"}],
 [3,2,60,118,9,{seats:3,wind:-100,pads:[[250,440,80,0,0]]}],
 [5,3,80,90,9,{stop:1,rocks:[[320,100,.9,18]]}],
 [5,2,65,88,9,{gust:170,pads:[[180,445,78,100,.8]]}],
 [5,3,60,88,9,{wind:120,rocks:[[290,80,.9,17],[400,90,-.7,16]]}],
 [5,3,80,88,10,{gust:170,stop:1,rocks:[[330,100,.9,19]],tip:"Last one on Ember Island"}],
 [3,2,45,98,8,{tip:"Low gravity. Go easy"}],
 [4,2,50,94,8,{portals:[70,400,290,190],tip:"In one ring, out the other"}],
 [4,2,55,92,8,{rocks:[[330,100,.7,20]],portals:[290,410,70,180]}],
 [4,2,55,92,8,{pads:[[180,440,80,90,.6]],rocks:[[300,70,-.8,18]]}],
 [3,2,55,116,9,{seats:3,portals:[60,420,300,170]}],
 [5,3,70,88,9,{stop:1,portals:[300,420,60,170]}],
 [5,2,60,86,9,{gust:90,rocks:[[340,100,.8,18]]}],
 [5,3,60,86,9,{rocks:[[290,90,.8,18],[410,90,-.8,17]],pads:[[180,460,76,100,.7]]}],
 [6,3,62,86,10,{gust:90,portals:[60,420,300,175],rocks:[[320,60,.9,17]]}],
 [6,3,75,84,11,{seats:2,stop:1,gust:100,portals:[300,425,60,175],rocks:[[330,80,.9,18]],pads:[[180,460,76,60,.8]],tip:"The last ferry line. Good luck"}]
];
root.BLOB_LEVELS=L.map(([n,on,speed,w,spare,x],i)=>({n,on,speed,w,spare:3+on+(i>11?1:0),seats:2,rocks:[],pads:[],wind:0,gust:0,stop:0,portals:null,tip:"",...x,G:i<20?900:560,world:Math.floor(i/10)}));
})(typeof window==="undefined"?globalThis:window);
