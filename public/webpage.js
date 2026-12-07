

var randomno = Math.floor(Math.random() * 8)+1 ;
var randomfile ="img"+randomno+".png" ;
var finalfile ="img/"+randomfile;

document.querySelector("#last img").setAttribute("src",finalfile);

document.querySelector("#surprise").addEventListener
     ("click",handle1click);
    function handle1click()
    {
        document.querySelector("#post").classList.add("sur");
        setTimeout(function(){
             document.querySelector("#post").classList.remove("sur");
        },60000);
    }
document.querySelector("#post").addEventListener
    ("click",handle2click);
    function handle2click()
    {
        document.querySelector("#last").classList.add("prise");
        setTimeout(function(){
             document.querySelector("#last").classList.remove("prise");
        },60000);
    }
    document.addEventListener
    ("click",handleclick);
    function handleclick()
    {
        document.querySelector("#pre").classList.add("pri");
        setTimeout(function(){
             document.querySelector("#pre").classList.remove("pri");
        },70000);}
       
         document.querySelector("#post").addEventListener
    ("click",handle3click);
    function handle3click()
    {
        var audio = new Audio("img/gifts.m4a");
        audio.play();
    }
     document.querySelector("#surprise").addEventListener
    ("click",handle4click);
    function handle4click()
    {
        var audio = new Audio("img/giftspre.m4a");
        audio.play();
    }
    





