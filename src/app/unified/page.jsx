

export default function Board(){

return <main style={{
padding:"7vw",
fontFamily:"Arial",
color:"#182c40",
maxWidth:1100,
margin:"auto"
}}>

<strong>
FUTUREFUNDED　 /　 R11.22-HF1
</strong>

<h1>Unified Product Experience</h1>

{[10,11].map(i=>

<section key={i}
style={{
padding:28,
marginBottom:18,
background:i===10?"#14273b":"#493526",
color:"white"
}}>

<h2>
{i===10
?"10 · Human Authority"
:"11 · Editorial Prestige"}
</h2>

{["auto","story","studio"].map((s,k)=>

<a key={s}

style={{
display:"inline-block",
padding:16,
margin:5,
color:"#16283d",
background:"white",
borderRadius:5,
textDecoration:"none"
}}

href={
"/editions/community/"+i+
"?review=1&scene="+s
}>

{[
"Full introduction",
"Story",
"Campaign Studio"
][k]} →

</a>

)}

</section>

)}

<p>Local creative review · No payments or publishing.</p>

</main>

}

