// Reviewed, conservative text-safe regions in the approved 1672×941 art.
// Tuples are normalized [left, top, right, bottom]; null means no overlay.
// Do not expand these rectangles without checking the corresponding artwork.
export const SAFE_REGIONS=Object.freeze({
 S01a:[.025,.10,.215,.49], S01b:[.025,.09,.365,.89],S01c:[.025,.09,.335,.88],
 S02a:[.025,.09,.285,.87], S02b:[.025,.09,.225,.84], S02c:[.025,.09,.355,.88],
 S03a:[.025,.09,.255,.88], S03b:[.025,.09,.255,.88], S03c:[.025,.09,.235,.88],
 S04a:[.025,.09,.235,.88], S04b:[.025,.09,.25,.88], S04c:[.025,.09,.25,.87],
 S05a:[.025,.09,.245,.88], S05b:[.025,.09,.21,.87], S05c:[.025,.09,.205,.83],
 S06a:[.025,.10,.22,.59], S06b:[.025,.10,.235,.60], S06c:[.025,.09,.23,.49],
 S07a:[.025,.09,.295,.88], S07b:[.025,.09,.255,.88], S07c:[.025,.09,.375,.88],
 S08a:[.025,.09,.20,.85], S08b:[.025,.09,.20,.83], S08c:[.025,.09,.375,.88],
 S09a:[.025,.09,.22,.66], S09b:[.025,.09,.25,.87], S09c:[.025,.09,.235,.85],
 S10a:[.025,.12,.225,.88], S10b:[.025,.09,.355,.88], S10c:[.025,.09,.295,.88],
 S11a:[.025,.09,.24,.87], S11b:[.025,.09,.25,.88], S11c:[.025,.09,.235,.87],
 S11d:[.025,.09,.235,.87], S11e:[.025,.09,.245,.87], S11f:[.025,.09,.355,.88],
 S12a:[.025,.10,.195,.60], S12b:[.025,.09,.22,.86], S12c:[.025,.10,.20,.60],
 S13a:[.025,.09,.24,.87], S13b:[.025,.09,.245,.87], S13c:[.025,.09,.24,.87],
});
export function safeRectangle(frame,width,height,minWidth=215){
 const zone=SAFE_REGIONS[frame];
 if(!zone||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
 // Match object-fit:cover and object-position:center 46% exactly.
 const scale=Math.max(width/1672,height/941),iw=1672*scale,ih=941*scale;
 const dx=(width-iw)/2,dy=(height-ih)*.46,margin=10;
 const left=Math.max(margin,dx+iw*zone[0]),right=Math.min(width-margin,dx+iw*zone[2]);
 const top=Math.max(margin,dy+ih*zone[1]),bottom=Math.min(height-margin,dy+ih*zone[3]);
 if(right-left<minWidth||bottom-top<95)return null;
 return {left,top,width:right-left,height:bottom-top};
}
