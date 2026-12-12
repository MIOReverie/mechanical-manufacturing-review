// 每个过程以 0～4 为连续时间，整数是可独立定位的教学节点。
const demonstrations=(()=>{
  const ink='#24485c',blue='#276892',red='#ab4129',green='#16685a',gold='#a16518',paper='#fffdf8';
  const clamp=x=>Math.max(0,Math.min(1,x));
  const mix=(a,b,t)=>a+(b-a)*clamp(t);
  const sub=(a,b)=>a+'<tspan dy="5" style="font-size:12px">'+b+'</tspan><tspan dy="-5"> </tspan>';
  const txt=(x,y,s,c=ink)=>`<text x="${x}" y="${y}" text-anchor="middle" style="fill:${c}">${s}</text>`;
  const line=(d,c=ink,w=2,fill='none',dash='')=>`<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const move=(x,y,art)=>`<g transform="translate(${x} ${y})">${art}</g>`;
  const tip=(msg,art)=>`<g data-engineering="${msg}">${art}</g>`;
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const arrow=(x,y,u,v,c=green)=>`<g transform="translate(${x} ${y}) rotate(${Math.atan2(v-y,u-x)*180/Math.PI})">${line('M0 0H'+Math.hypot(u-x,v-y)+'l-8 -4m8 4l-8 4',c,2.6)}</g>`;
  const pair=fn=>repeat(2,i=>move(8+320*i,0,fn(i)));
  const steel='url(#@steel)',fire='url(#@fire)',sand='url(#@sand)';
  function svg(id,title,art){
    const base='lab-'+id+'-';
    return `<svg role="img" aria-label="${title}" viewBox="0 0 656 346" class="drawing lab-svg"><title>${title}</title>
    <defs>
      <linearGradient id="@steel" x2="0" y2="1"><stop stop-color="#deedf2"/><stop offset=".42" stop-color="#aecbd9"/><stop offset="1" stop-color="#729aad"/></linearGradient>
      <linearGradient id="@fire" x2="1" y2=".3"><stop stop-color="#d27739"/><stop offset=".6" stop-color="#ffb85e"/><stop offset="1" stop-color="#ffe495"/></linearGradient>
      <pattern id="@sand" width="13" height="11" patternUnits="userSpaceOnUse"><rect width="13" height="11" fill="#ecdcbf"/><path stroke="#b49f81" d="M2 3h2m4 5h2M11 2h1"/></pattern>
    </defs>${art}</svg>`.replaceAll('@',base);
  }
  function heat(t,m){
    const names=['完全退火','正火','淬火＋低温回火','调质'];
    const colors=[green,blue,gold,red];
    const paths=[
      [[66,281],[165,66],[263,66],[398,194],[607,281]],
      [[66,281],[165,66],[263,66],[331,205],[438,281]],
      [[66,281],[165,66],[263,66],[293,281],[375,236],[488,236],[607,281]],
      [[66,281],[165,66],[263,66],[293,281],[375,161],[488,161],[607,281]]];
    const notes=['炉冷允许充分扩散，得到铁素体与较粗片状珠光体。','空冷过冷度较大，珠光体片层更细。','淬火后在 150～250 ℃ 回火，保留高硬度。','淬火后在 500～650 ℃ 回火，获得良好综合力学性能。'];
    const points=paths[m],c=colors[m];
    const progress=m>1&&t>3?3+(t-3)*3:t;
    const k=Math.min(Math.floor(progress),points.length-2);
    const [x,y]=points[k].map((v,j)=>mix(v,points[k+1][j],progress-k));
    const route=p=>'M'+p.map(a=>a.join(' ')).join('L');
    return line('M65 26V297H630')+txt(75,17,'温度')+txt(600,323,'时间 →')+
      ['ccm','c3','c1'].map((s,i)=>tip(['过共析钢越过这条线，碳化物可全部溶进奥氏体。','亚共析钢完全奥氏体化的加热临界点。','加热时珠光体开始转变为奥氏体。'][i],
      line('M65 '+(41+32*i)+'H620',ink,1,'none','6 6')+txt(34,45+i*32,sub('A',s)))).join('')+
      paths.map((p,i)=>tip(notes[i],line(route(p),colors[i],i===m?2.4:1.5,'none',i===m?'4 4':'2 6'))).join('')+
      line(route([...points.slice(0,k+1),[x,y]]),c,4)+dot(x,y,8,paper)+dot(x,y,5,c)+
      tip('亚共析钢保温，使铁素体充分转变，奥氏体成分趋于均匀。',dot(263,66,5,ink)+txt(212,58,'保温 · A'))+
      tip(notes[m],txt(458,25,names[m],c)+txt(462,129,['A → F ＋ P','A → F ＋ 细片 P','A → M → '+sub('M','回'),'A → M → '+sub('S','回')][m],c))+
      (m>1?tip('快冷后及时回火，降低淬火残余应力。',dot(293,281,5,red)+txt(293,322,'淬火 · M',red)+dot(488,m===2?236:161,5,c)+txt(535,m===2?225:151,m===2?'低温回火':'高温回火',c)):tip(notes[m],dot(points[3][0],points[3][1],5,c)+txt(points[3][0]+40,points[3][1]-12,m?'细片 P':'F ＋ P',c)+txt(181,253,'F ＋ P')))+
      txt(123,322,'亚共析钢示例');
  }
  function cast(t){
    const outline='M46 198H198V159H340V117H443V49H561V117H610V272H46Z';
    // 沿三段台阶依次截短液池，下方液池闭合以后只保留冒口中的液体。
    const x=46+418*clamp(t/3.2),wall=4+73.5*clamp(t/3.2);
    const neck=58*clamp((t-2.7)/1.3),r=clamp(t-3.2)/.8;
    const left=443+neck,right=561-neck,top=49+7*clamp(t-2.8);
    const floor=272-wall,level=h=>Math.min(floor,h+wall);
    const front=Math.max(x,wall>=56.5?340+wall:wall>=37?198+wall:46);
    const boundary=front<198+wall?`M${front} ${level(198)}H${198+wall}V${level(159)}H${340+wall}`:
      front<340+wall?`M${front} ${level(159)}H${340+wall}`:`M${front} ${level(117)}`;
    const liquid=t<3.2?
      boundary+`V${level(117)}H${left}V${top}H${right}V${level(117)}H${610-wall}V${floor}H${front}Z`:
      `M${left} ${top}H${right}V${mix(floor,95,r)}H${left}Z`;
    return txt(198,29,'凝固方向 · 冷端 → 热端')+arrow(46,49,368,49)+
      line(outline,ink,2.5,steel)+
      `<defs><clipPath id="@castClip"><path d="${outline}"/></clipPath></defs><g clip-path="url(#@castClip)">`+
      repeat(28,i=>line('M'+(30+24*i)+' 275l95 -175','#547c92',.7))+
      tip('橙色为尚未凝固的金属。液池保持与冒口相通，才能补入金属。',t<4?line(liquid,'none',0,fire):'')+
      (t<3.2?tip('前沿从薄端向厚部推进，亮色区域最后凝固。',line(liquid,green,1.8,'none','5 4')):'')+
      (t>3.2?tip('最后的体积亏损集中在可切除的冒口内。',line(`M466 48H538L524 ${50+r*22}L512 ${50+r*31}L503 ${50+r*55}L490 ${50+r*25}Z`,ink,2,paper)):'')+'</g>'+
      tip('冒口是储液区，颈部要保持通畅直到热节凝固。',txt(503,30,'冒口')+line('M443 117H561',ink,1,'none','5 4'))+
      (t>0&&t<2.95?repeat(3,i=>arrow(475+i*26,65+((t*62)%30),475+i*26,127+((t*62)%30),red)): '')+
      txt(118,185,'薄壁')+txt(267,146,'过渡段')+txt(388,103,'厚壁')+
      txt(333,305,t<3.2?'蓝灰 · 已凝固　　橙黄 · 液态　　红箭头 · 补液':'铸件本体致密　·　冒口顶部集中缩孔')+
      txt(329,331,'理想补缩截面 · 冒口颈保持连通');
  }


  function bend(t){
    const a=Math.PI/4*clamp((t-1)/2)-clamp(t-3)*Math.PI/36;
    const R=30,cs=Math.cos(a);
    const y=142+134*Math.tan(a)-52*(1/cs-1);
    const bottom=y-6-30*(1-clamp(t))-112*clamp(t-3);
    function strip(theta,h,r){
      const s=Math.sin(theta),c=Math.cos(theta),b=224-R*theta;
      const x=r*s,z=h-R+r*c;
      return `M${328-x-b*c} ${z-b*s}L${328-x} ${z}A${r} ${r} 0 0 0 ${328+x} ${z}L${328+x+b*c} ${z-b*s}`;
    }
    const die='M44 148H194Q201 148 205.31 152.69L317 264.38Q328 275.38 339 264.38L450.69 152.69Q455 148 462 148H612V300H44Z';
    const punch=`M238 ${bottom-100}V${bottom-80}L311.03 ${bottom-7.03}A24 24 0 0 0 344.97 ${bottom-7.03}L418 ${bottom-80}V${bottom-100}Z`;
    return tip('凹模入口圆角使接触位置平稳移动，减少局部擦伤。',line(die,ink,2,steel)+txt(119,233,'凹模')+txt(136,192,sub('r','d'))+line('M152 185L201 153'))+
      tip('凸模圆角控制内弯曲半径，过小会使外层拉应变增大。',line(punch,ink,2,steel)+txt(328,bottom-55,'凸模')+txt(328,bottom-22,sub('r','p')))+
      (t>3?line(strip(Math.PI/4,142+134-52*(Math.SQRT2-1),30),red,2,'none','5 5'):'')+
      tip('圆角内侧纤维缩短受压，外侧伸长受拉。',line(strip(a,y,30),'#e7a455',12)+line(strip(a,y,24),blue,2)+line(strip(a,y,36),red,2))+
      tip('中性层纵向长度近似不变，展开长度按此层计算。',line(strip(a,y,30),green,2.8,'none','6 4')+txt(329,327,'中性层',green))+
      txt(144,327,'内侧受压',blue)+txt(514,327,'外侧受拉',red)+
      tip('模具工作面之间需留出容纳板厚的间隙，非等比例示意。',txt(531,215,'模具间隙')+line(`M487 209L400 ${bottom-54}`,ink,1.4)+arrow(406,bottom-52,414,182,red))+
      txt(117,28,t>3?'卸载回弹':'板料内夹角')+txt(116,55,Math.round(180-a*360/Math.PI)+'°',red)+
      (t>3?txt(515,29,'虚线 · 加载 90°',red):txt(522,29,'V 形弯曲'));
  }
  function mold(t){
    const lift=clamp(t)*45,up=clamp(t-1)*65,closed=clamp(t-2),shift=clamp(t-3)*17;
    return pair(i=>{
      const step=i?20:0,split=157;
      const dx=i?shift:0,dy=lift*(1-closed);
      const top=`M24 81H274V${split+step}H205L198 ${split+step-39*i}H105L98 157H24Z`;
      const base=`M24 157H98L109 219H194L205 ${157+step}H274V251H24Z`;
      const model=`M98 157L105 ${157+step-39*i}H198L205 ${157+step}L194 219H109Z`;
      return txt(152,24,i?'阶梯分型 · 跨箱成形':'平直分型 · 主体在下箱')+
        tip('砂型深处较窄，沿起模方向逐渐放宽，取模时侧壁就能脱离型砂。',line(base,ink,2,sand)+line('M98 157V219',blue,1.5,'none','4 3'))+
        tip('上箱沿导向抬起。两箱都形成外轮廓时，定位偏差会传给铸件。',`<g opacity="${1-clamp((t-1)*4)*(1-clamp((t-2)*4))}">`+move(dx,-dy,line(top,ink,2,sand)+txt(65,111,'上箱'))+'</g>')+
        (closed===0?`<g opacity="${1-clamp((t-1.75)*4)}">`+move(0,-up,tip('蓝色模样向上拔出，斜度使接触面迅速分离。',line(model,ink,2,steel)+txt(150,192,'模样')))+ '</g>':'')+
        (t>2?line(`M98 157L109 219H194L205 ${157+step}H${205+dx}L${198+dx} ${157+step-39*i}H${105+dx}L${98+dx} 157Z`,ink,1,closed===1?fire:'#f7f1e4'):'')+
        line(`M16 157H151V${157+step}H283`,red,1.7,'none','6 5')+txt(64,234,'下箱')+
        (t<2?arrow(151,145-up*.4,151,101-up*.4):i?arrow(196,94,241,94,red):'')+
        (dx>0?tip('错箱在分型处留下台阶，跨箱尺寸受到影响。',line('M201 164h30v26h-30Z',red,2)+line('M225 191L248 260',red)):'')+
        txt(151,285,i?'两半型腔均参与成形':'外轮廓由同一砂箱保证')+
        txt(151,317,i&&t>3?'横向偏移 → 错箱台阶':'虚线 · 分型位置',red);
    });
  }
  function forge(t){
    return pair(i=>{
      const contact=clamp(t)*33,release=clamp(t-3)*32;
      const q=clamp((t-1)/2);
      const h=i?104-46*q:140-68*q;
      const w=i?155*104/h:102*140/h;
      const left=153-w/2,top=254-h,b=i?0:12*q;
      const xAt=(s,z)=>153+s*(w/2+b*(6*z*(1-z)-1));
      const fibre=s=>'M'+Array.from({length:21},(_,k)=>xAt(s,k/20)+' '+(top+h*k/20)).join('L');
      const outline=fibre(-1)+'L'+xAt(1,1)+' 254'+repeat(21,k=>'L'+xAt(1,1-k/20)+' '+(254-h*k/20))+'Z';
      const press=i?103+146*q:153;
      return txt(153,26,i?'拔长 · 轴向延伸':'镦粗 · 横向扩展')+
        tip('上砧施压，下砧支承。拔长图以多次压下后的平均截面表示。',rect(13,254,280,22,steel)+rect(press-(i?48:110),top-55+contact-release,i?96:220,22,steel)+arrow(press,top-81+contact-release,press,top-60+contact-release))+
        tip('虚线为原始轮廓。等厚纵剖面示意，忽略烧损和宽展。',line(outline,ink,2,fire)+line(i?'M75.5 150h155v104h-155Z':'M102 114h102v140H102Z',ink,1,'none','5 4'))+
        tip('流线随材料一起变形。镦粗端面摩擦造成鼓形，拔长后纵向流线拉长。',repeat(7,j=>line(i?`M${left+3} ${top+h*(j+1)/8}h${w-6}`:fibre((j-3)/4),'#92471e',1.6)))+
        txt(153,301,i?'截面积比 '+(h/104).toFixed(2):'高度比 '+(h/140).toFixed(2))+
        txt(153,327,i?'长度比 '+(104/h).toFixed(2):'平均截面积比 '+(140/h).toFixed(2),red);
    });
  }
  function weld(t){
    return pair(i=>{
      const q=clamp((t-.5)/3.5),x=86+157*q,energy=clamp(t*1.8)*(1-clamp((t-3.7)/.3)),arc=4*Math.sin(t*40);
      return txt(153,25,i?'反接 DCEP · 焊条正':'正接 DCEN · 焊条负')+
        tip('工件极性与焊条相反。热晕越亮，模型中该侧受热越集中。',rect(10,210,291,55,steel)+txt(155,256,i?'工件 −':'工件 ＋'))+
        tip('灰褐色熔渣覆盖已形成的焊缝，保护正在冷却的金属。',line(`M30 210H${x}V226H30Z`,ink,1,'#748c9b')+line(`M30 202H${x-24}l10 8H30Z`,'#745236',1,'#957456')+txt(50,185,'熔渣')+line('M50 190v13'))+
        move(x,0,tip('外层为药皮，焊芯导电并提供填充金属。',line('M47 55L6 159','#947456',26)+line('M47 55L6 159',ink,12))+
        `<g opacity="${energy}">`+
        tip('药皮分解形成保护气氛，熔滴经弧区过渡。','<ellipse cx="2" cy="178" rx="56" ry="47" fill="#fff2ba70" stroke="#b27e40" stroke-dasharray="4 4"/>'+
          repeat(5,j=>dot(4,159,(i?37:19)-j*3,'#f5511521')+dot(0,211,(i?20:40)-j*3,'#f5511521')))+
        tip('电弧位于焊条端部和工件之间，亮芯表示放电通道。',line(`M6 160Q${arc} 179 0 208`,'#ffca53',14)+line(`M6 160Q${arc} 179 0 208`,paper,6)+dot(4,165+(t*98)%34,4,red))+
        tip('液态熔池随热源移动，后方金属凝固形成焊缝。',line('M-36 207Q-12 196 32 210Q0 243 -36 207Z',red,2,fire))+'</g>')+
        txt(62,82,'药皮')+line(`M83 80L${x+35} 80`,ink,1)+
        (energy>0?txt(x-44,121,'电弧')+line(`M${x-39} 126L${x-5} 180`,ink,1):'')+
        (energy>0?txt(x<160?243:79,161,'保护区',green)+line(x<160?`M214 160L${x+53} 169`:`M109 160L${x-51} 169`,green,1.2):'')+txt(x,238,t>=4?'凝固区':t===0?'引弧位置':'熔池')+
        txt(154,295,i?'模型 · 焊条侧热量较多':'模型 · 工件侧热量较多',red)+
        txt(154,324,i?'课堂举例 · 薄板':'课堂举例 · 厚板');
    });
  }


  const demo=(id,title,en,point,diagram,draw,steps,note,modes=[])=>({
    id,title,en,point,diagram,steps,note,modes,render:(t,m=0)=>svg(id,title,draw(t,m))
  });
  return [
    demo('heat','热处理温度路径','Heat treatment cycle','k-5-1','fig-heat',heat,[
      ['原始组织','以亚共析钢为例，起点为铁素体与珠光体。选择工艺，对照下方虚线路径。'],
      ['加热','超过 Ac1 后开始奥氏体化，升至 Ac3 以上约 30～50 ℃。'],
      ['保温','使截面温度趋于一致，获得所需奥氏体组织。'],
      ['冷却',['炉冷缓慢，碳有时间扩散，逐渐形成铁素体和珠光体。','空冷比炉冷快，通常形成较细的珠光体。','快速冷却抑制扩散，淬透处以马氏体为主。','淬火后以马氏体为主，须及时进行高温回火。']],
      ['最终组织',['完全退火得到铁素体和珠光体，便于后续切削。','正火得到铁素体和较细的珠光体，强硬度通常高于炉冷。','150～250 ℃ 低温回火，得到回火马氏体，保留较高硬度。','500～650 ℃ 高温回火，得到回火索氏体，兼顾强度和韧性。']]
    ],'实线为已走过的路径。Accm 仅对照过共析钢的临界点，三条线不属于同一成分，时间与温度均为示意。',['完全退火','正火','淬火＋低温回火','调质']),
    demo('cast','顺序凝固与冒口补缩','Riser feeding','k-7-3-1','fig-cast',cast,[
      ['充型结束','薄端单位体积的散热面积较大，先冷却。冒口内储存可补入的金属液。'],
      ['薄端结壳','金属从型壁向内凝固，薄壁的上下固壳最先相遇。'],
      ['前沿推进','凝固由远端向厚节推进。红箭头表示冒口向液池供液，与凝固推进方向不同。'],
      ['热节封闭','厚壁中心最后一点液体仍与冒口相通。若冒口颈先冻结，缩孔将留在本体。'],
      ['冒口凝固','体积亏损集中在冒口顶部，切掉冒口后留下致密本体。']
    ],'理想顺序凝固示意。温度由左侧薄端向右上方冒口升高，实际补缩范围还受合金及铸型影响。'),
    demo('bend','V 形模内的板料弯曲','V-die bending','k-10-4','fig-bend',bend,[
      ['定位','板料对中放在两侧凹模圆角上，绿色虚线表示中性层。'],
      ['接触','凸模接触板料中部。注意模具圆角与板厚的位置关系。'],
      ['塑性弯曲','凸模继续下压，板料在两侧支点滑动，外层拉长，内层缩短。'],
      ['加载终点','内夹角达到示例值 90°。圆角区既有塑性应变，也有可恢复的弹性应变。'],
      ['卸载回弹','凸模退回，内夹角由 90° 张开至示例值 100°。红虚线保留加载轮廓。']
    ],'回弹角为教学放大值。实际回弹取决于材料、相对弯曲半径与成形方式。'),
    demo('mold','砂型铸造分型面与起模方向对比','Mould parting','k-8-2','fig-mold',mold,[
      ['比较分型','左侧主体在同一下箱，右侧由两箱共同形成。先沿红虚线找接合位置。'],
      ['开箱','上箱抬起，露出模样。分型面需要允许各部分沿起模方向退出。'],
      ['起模','模样上提，侧壁与蓝色竖直基准的夹角为起模斜度。深处较窄，减小刮砂风险。'],
      ['合箱','两半砂型重新定位，橙色表示型腔对应的铸件轮廓。'],
      ['偏移对比','右侧上箱位置偏移后形成错箱台阶。左侧主要轮廓在同一箱内，不跨接合面。']
    ],'右图为突出定位误差而重叠显示轮廓。两种分型都靠准确定位，错箱看上下箱有没有横向偏移。'),
    demo('forge','自由锻基本工序 · 镦粗与拔长','Upsetting and drawing','k-9-3-2','fig-foundry-9-4',forge,[
      ['辨认轴向','左侧以竖直方向为轴，右侧以水平方向为轴。虚线标记初始轮廓。'],
      ['砧面接触','上砧接触坯料，下砧支承，接触面摩擦限制横向流动。'],
      ['压下与送进','镦粗中部向外鼓起。拔长分段压下并送进，截面逐步减小。'],
      ['比较流线','镦粗时纵向流线弯曲，拔长时流线向长度方向延伸。'],
      ['抬砧核算','比较变形前后两组比值，平均截面积比与轴向长度比之积约为 1。']
    ],'忽略烧损、压实和宽展，按体积守恒绘制。拔长以移动砧位和多道次平均外形示意。'),
    demo('weld','焊条电弧焊熔池与直流正反接','Arc welding polarity','k-11-2','fig-weld-polarity',weld,[
      ['辨认极性','正接时焊条负、工件正，反接时焊条正、工件负。先读正负号。'],
      ['形成电弧','热源集中在弧区，药皮分解产生保护气体，图中以虚线圈表示。'],
      ['熔滴过渡','焊芯熔滴进入熔池，母材局部熔化。比较两侧橙色热晕。'],
      ['熔渣覆盖','热源向右移动，左侧熔渣覆盖焊缝，减少高温金属与空气接触。'],
      ['冷却凝固','熔池凝固，留下焊缝与表面渣壳。实际熔深还受药皮和熔滴过渡影响。']
    ],'虚线圈为药皮产生的保护气氛。热晕和厚薄板搭配仅演示课堂阳极受热模型。焊条电弧焊中药皮与熔滴也影响传热，可用两种极性的焊条常见反接熔深更大，选用以焊材说明为准。')
  ];
})();

function connectDemo(item){
  const root=document.getElementById('demo-'+item.id);
  const frame=root.querySelector('.demo-frame'),status=root.querySelector('.step-status');
  const steps=[...root.querySelectorAll('[data-step]')], modes=[...root.querySelectorAll('[data-mode]')];
  const button=name=>root.querySelector('[data-demo-control="'+name+'"]');
  const slider=root.querySelector('[data-time]'), speed=root.querySelector('[data-speed]');
  const bubble=root.querySelector('.lab-tip'),last=steps.length-1;
  let time=0,mode=0,anim=0,goal=null,prior=0,run=false,previous='';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function paint(){
    frame.innerHTML=item.render(time,mode);
    slider.value=time;
    const index=Math.floor(time),key=index+'-'+mode;
    if(previous!==key){
      const body=item.steps[index][1];
      status.innerHTML=(index+1)+'/'+steps.length+' · '+technical(Array.isArray(body)?body[mode]:body);
      steps.forEach((s,i)=>i===index?s.setAttribute('aria-current','step'):s.removeAttribute('aria-current'));
      modes.forEach((s,i)=>s.setAttribute('aria-pressed',String(mode===i)));
      previous=key;
    }
    button('play').textContent=run?'暂停':time===last?'重播':'播放';
    button('prev').disabled=time===0;
    button('next').disabled=time===last;
  }
  function stop(){
    cancelAnimationFrame(anim);anim=0;run=false;goal=null;prior=0;
    bubble.hidden=true;
  }
  function tick(now){
    const dt=prior?Math.min(80,now-prior):0;
    prior=now;
    const step=dt*Number(speed.value)/(run?2250:420);
    if(Math.abs(goal-time)<=step){time=goal;stop();}
    else {time+=Math.sign(goal-time)*step;anim=requestAnimationFrame(tick);}
    paint();
  }
  function seek(next,auto=false,instant=false){
    stop();
    next=Math.max(0,Math.min(last,next));
    if(instant||(!auto&&reduced.matches)||next===time)time=next;
    else {goal=next;run=auto;anim=requestAnimationFrame(tick);}
    paint();
  }
  button('play').onclick=()=>{
    if(run){stop();paint();return;}
    if(time===last)time=0;
    seek(last,true);
  };
  button('prev').onclick=()=>seek(Math.ceil(!run&&goal!==null?goal:time)-1);
  button('next').onclick=()=>seek(Math.floor(!run&&goal!==null?goal:time)+1);
  button('reset').onclick=()=>seek(0,false,true);
  slider.oninput=()=>seek(+slider.value,false,true);
  steps.forEach((b,i)=>b.onclick=()=>seek(i));
  modes.forEach((b,i)=>b.onclick=()=>{mode=i;paint();});
  frame.onpointermove=e=>{
    const hit=e.target.closest('[data-engineering]');
    bubble.hidden=!hit;
    if(!hit)return;
    bubble.textContent=hit.dataset.engineering;
    const r=frame.parentNode.getBoundingClientRect();
    bubble.style.left=Math.min(Math.max(0,e.clientX-r.left-65),r.width-bubble.offsetWidth)+'px';
    bubble.style.top=Math.max(0,e.clientY-r.top-bubble.offsetHeight-15)+'px';
  };
  frame.onpointerleave=()=>bubble.hidden=true;
  pauseDemos.push(()=>{if(anim){stop();paint();}});
  paint();
}
