import express from "express";

const router = express.Router();

router.post("/",(req,res)=>{
  try{
    res.status(200).json({message:"ask router"});
  }catch(err){
    console.log("error = ", err);
    res.status(502).json({ error: "Couldn't answer right now. Please try again." });
  }
})

router.get("/",(req,res)=>{
  try{
    res.status(200).json({message:"ask router called"});
  }catch(err){
    console.log("error = ", err);
    res.status(502).json({ error: "Couldn't answer right now. Please try again." });
  }
})

export default router;