const express=require('express')
const bcrypt=require('bcrypt')
const morgan=require('morgan')
const session = require('express-session')
const candidateModel = require('./models/candidate')
const voterModel = require('./models/voter')



require('dotenv').config();

const app=express()
const PORT=process.env.PORT

app.set("view engine",'ejs')

app.use(express.static('public'))

app.use(express.json())
app.use(express.urlencoded({extended:true}))

app.use(session({
    secret: "voting_secret",
    resave: false,
    saveUninitialized: false
}))


const db=require('./config/db')
const userModel=require('./models/user')



app.get('/signup',(req,res)=>{
    res.render('signup')
})

app.post('/login',async(req,res)=>{
    try{
        console.log(req.body)
        const {username,email,password}=req.body
        const hashedpassword=await bcrypt.hash(password,10)
        await userModel.create({
            username:username,
            email:email,
            password:hashedpassword,
        })
        res.render('login')
    }catch(err){
        res.send("error")
    }
})
app.post('/home', async(req,res)=>{
    try{
        const{email,password}=req.body
        const user=await userModel.findOne({email});

        if(!user){
            return res.send("User not found")
        }

        const isMatch=await bcrypt.compare(password, user.password)

        if(!isMatch){
            return res.send("Invalid password")
        }

        req.session.userEmail = user.email

        res.redirect('/vote')

    }catch(err){
        res.send("Error in login")
    }
})


app.get('/vote', async (req, res) => {

    if(!req.session.userEmail){
        return res.redirect('/signup')
    }

    res.render('vote', {message: null})

})

app.post('/vote', async (req, res) => {

    try{

        const email = req.session.userEmail

        if(!email){
            return res.redirect('/signup')
        }

        const voter = await voterModel.findOne({email})

        // Case 1: Not in voters list
        if(!voter){
            return res.render('vote', {message: "You are not in the voters list."})
        }

        // Case 2: Already voted
        if(voter.hasVoted){
            return res.render('vote', {message: "You have already voted."})
        }

        const candidateName = req.body.candidate

        const candidate = await candidateModel.findOne({name: candidateName})

        if(!candidate){
            return res.render('vote', {message: "Invalid candidate."})
        }

        // Increase vote count
        candidate.votes += 1
        await candidate.save()

        // Mark voter as voted
        voter.hasVoted = true
        await voter.save()

        res.render('vote', {message: "Vote submitted successfully."})

    }
    catch(err){
        res.send("Voting error")
    }

})



app.get('/results', async (req, res) => {

    try{

        const candidates = await candidateModel.find()

        if(candidates.length === 0){
            return res.render('results', {
                candidates: [],
                winnerMessage: "No candidates available"
            })
        }

        // Find max votes
        let maxVotes = Math.max(...candidates.map(c => c.votes))

        // Find all candidates with max votes
        let winners = candidates.filter(c => c.votes === maxVotes)

        let winnerMessage = ""

        if(maxVotes === 0){
            winnerMessage = "No votes have been cast yet"
        }
        else if(winners.length === 1){
            winnerMessage = `Winner: ${winners[0].name}`
        }
        else{
            let names = winners.map(w => w.name).join(", ")
            winnerMessage = `It's a tie between: ${names}`
        }

        res.render('results', {
            candidates: candidates,
            winnerMessage: winnerMessage
        })

    }
    catch(err){
        res.send("Error loading results")
    }

})



app.listen(PORT,()=>{
    console.log("server running on port 3000");
})


