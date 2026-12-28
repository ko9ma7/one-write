'use strict';
function parseDraft(source){
 const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const lines=source.trim().replace(/\r/g,'').split('\n');if(!lines[0])return {title:'',html:''};
  const head=lines[0].startsWith('# ')?lines.shift().slice(2):'';
  const inline=s=>{
   const photo=s.match(/^!\[([^\]]*)\]\((https:\/\/\S+)\)$/);
   if(photo&&/^https:\/\//.test(photo[2]))return '<img referrerpolicy="no-referrer" src="'+esc(photo[2])+'" alt="'+esc(photo[1])+'">';
   return esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)"]+)\)/g,'<a href="$2">$1</a>')
  };
  function styledParagraph(line){
   const parts=line.match(/^@style (.+?) \| (.+)$/);
   if(!parts)return '';
   const block=[],text=[];
   for(const token of parts[1].split(/\s+/)){
    const value=token.slice(token.indexOf('=')+1);
    if(/^align=(left|center|right|justify)$/.test(token))block.push('text-align:'+value);
    else if(/^line=(1[5-9]0|2[01]0)$/.test(token))block.push('line-height:'+Number(value)/100);
    else if(/^size=(11|13|15|16|19|24|28|30|34|38)$/.test(token))text.push('font-size:'+value+'px');
    else if(/^(color|bg)=#[0-9a-fA-F]{6}$/.test(token))text.push((token.startsWith('bg=')?'background-color:':'color:')+value);
    else return '';
   }
   const body=inline(parts[2]);
   return '<p'+(block.length?' style="'+block.join(';')+'"':'')+'>'+(text.length?'<span style="'+text.join(';')+'">'+body+'</span>':body)+'</p>'
  }
  let html='',group='',code=false;
  for(const line of lines){
   const type=/^[-*] /.test(line)?'ul':/^\d+\. /.test(line)?'ol':/^\|.*\|$/.test(line)?'table':'';
   if(!code&&group!==type){if(group)html+='</'+group+'>';if(type)html+='<'+type+'>';group=type}
   if(line.startsWith('```')){html+=code?'</pre>':'<pre>';code=!code;continue}
   if(code){html+=esc(line)+'\n';continue}
   if(!line.trim())continue;
   if(line.startsWith('@style ')){
    const styled=styledParagraph(line);
    if(styled){html+=styled;continue}
   }
   if(type==='table'){
    if(!/^\|[\s|:-]+\|$/.test(line))html+='<tr>'+line.slice(1,-1).split('|').map(v=>'<td>'+inline(v.trim())+'</td>').join('')+'</tr>';continue
   }
   if(line==='---'){html+='<hr>';continue}
   const tag=type?'li':line.startsWith('## ')?'h2':line.startsWith('### ')?'h3':line.startsWith('> ')?'blockquote':'p';
   html+='<'+tag+'>'+inline(line.replace(/^(#{2,3}|>|[-*]|\d+\.) /,''))+'</'+tag+'>'
  }
  if(group)html+='</'+group+'>';

 if(code)html+='</pre>';
 return {title:head,html}
}
if(typeof module!=='undefined')module.exports=parseDraft;
