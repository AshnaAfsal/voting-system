const mongoose=require('mongoose')

const db=mongoose.connect('mongodb://localhost:27017/votingDB').then(()=>{
    console.log("db is connected");

})
module.exports=db