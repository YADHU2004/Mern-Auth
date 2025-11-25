import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import userModel from "../../models/userModel.js";
import mongoose from "mongoose";
import transporter from "../nodemailer.js";
export const register=async (req,res)=>{ //user registration
  const {name,email,password}=req.body;

  if(!name || !email || !password){
    return res.json({success: false,message:"All fields are required"});
  }
  try{
    const existingUser=await userModel.findOne({email})
    if(existingUser){
      return res.json({success:false,message:"User already exists"});
    }
    const hashedPassword=await bcrypt.hash(password,10);   
    const user=new userModel({name, email, password:hashedPassword});
    await user.save();

    const token=jwt.sign({id: user._id}, process.env.JWT_SECRET, {expiresIn:'7d'});
    res.cookie("token",token,{
      httpOnly:true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
      maxAge: 7*24*60*60*1000 
    });
    //sending welcome email to new user
    const mailOptions={
        from:process.env.SENDER_EMAIL,
        to:user.email,
        subject:"Welcome to Our Platform",
        text:`Hello ${name},\n\nWelcome to our platform! We're excited to have you on board.\n\nBest regards,\nThe Team`
    };
    await transporter.sendMail(mailOptions);
    res.json({success:true,message:"User registered successfully"});
  }
  catch(error){
    res.json({success:false,message: error.message});
  }

};

export const login = async(req,res)=>{//user login
    const {email,password}=req.body;
    if(!email || !password){
        return res.json({success:false,message:"All fields are required"});
    }
    try{
        const user=await userModel.findOne({email});
        if(!user){
            return res.json({success:false,message:"User does not exist"});
        }
        const isMatch=await bcrypt.compare(password,user.password);
        if(!isMatch){
            return res.json({success:false,message:"Invalid password"});
        }
         const token=jwt.sign({id: user._id}, process.env.JWT_SECRET, {expiresIn:'7d'});
    res.cookie("token",token,{
      httpOnly:true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
      maxAge: 7*24*60*60*1000 
    });
    return res.json({success:true,message:"Login successful"});
    }
    catch(error){
        res.json({success:false,message: error.message});
    }
}
export const logout=async(req,res)=>{//user logout
    try{
       res.clearCookie("token",{
        httpOnly:true,
        secure: process.env.NODE_ENV === 'production',  
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict'
    })
    return res.json({success:true,message:"Logout successful"});
    }
    catch (error){
        res.json({success:false,message: error.message});
    }
}

export const sendVerifyOtp=async(req,res)=>{//after registration send otp to verify email
    try{
       const {userId}=req.body;
       const user=await userModel.findById(userId);
       if(user.isAccountVerified){
        return res.json({success:false,message:"Account already verified"});
       }
         const otp= String (Math.floor(100000 + Math.random() * 900000));
          user.verifyOtp=otp;
          user.verifyOtpExpireAt=Date.now()+24*60*60*1000; //24 hours
          await user.save();
          const mailOptions={
            from:process.env.SENDER_EMAIL,
            to:user.email,
            subject:"Account Verification OTP",
            text:`Your OTP is ${otp},\n\n Verify using this otp.`  
        }
             await transporter.sendMail(mailOptions);
    return res.json({success:true,message:"OTP sent to your email"});
    }
   
   
    catch(error){
     res.json({success:false,message: error.message});
    }
}
export const verifyEmail= async(req,res)=>{//verify email using otp
    const {userId, otp}=req.body;

    if(!userId || !otp){
        return res.json({success:false,message:"Missing Details" })
    }
    try{
      const user=await userModel.findById(userId);
      if(!user){
        return res.json({success:false, message:"User not Found"})
      }
      if(user.verifyOtp===''|| user.verifyOtp!==otp){
        return res.json({success:false, message:"Invalid OTP"})
      }
      if(user.verifyOtpExpireAt<Date.now()){
        return res.json({success:false, message:"OTP Expired"})
      }
        user.isAccountVerified=true;
        user.verifyOtp='';
        user.verifyOtpExpireAt=0;
        await user.save();
        return res.json({success:true, message:"Email verified successfully"});
    }
    catch (error){
        return res.json({success:false, message:error.message})
    }
  
}
export const isAuthenticated=async(req,res)=>{//check user authentication
    try{
       return res.json({success:true});

    }
    catch(error){
     res.json({success:false,message: error.message});   
    }
}
export const sendResetOtp=async(req,res)=>{//send otp to reset password
              const {email}=req.body;  
                if(!email) {
                    return res.json({success:false,message:"Email is required"});
                }
                try{
                     const user=await userModel.findOne({email});
                     if(!user){
                        return res.json({success:false,message:"User not found"});
                     }
            const otp= String (Math.floor(100000 + Math.random() * 900000));
          user.resetOtp=otp;
          user.resetOtpExpireAt=Date.now()+15*60*1000; //15 minutes
          await user.save();
          const mailOptions={
            from:process.env.SENDER_EMAIL,
            to:user.email,
            subject:"Password reset OTP",
            text:`Your OTP for resetting your password is ${otp},\n\n Verify using this otp for resetting.`  
        }
             await transporter.sendMail(mailOptions);
    return res.json({success:true,message:"OTP sent to your email"});

                }
                catch(error){
                    res.json({success:false,message: error.message});
                }   

}
export const resetPassword=async(req,res)=>{//reset user password

const {email, otp, newPassword}=req.body;
if(!email || !otp || !newPassword){
    return res.json({success:false,message:"All fields are required"}); 
}
try{
  const user=await userModel.findOne({email});
  if(!user){
    return res.json({success:false,message:"User not found"});
  }
 if(user.resetOtp==='' || user.resetOtp!==otp){
    return res.json({success:false,message:"Invalid OTP"});
 } 
 if(user.resetOtpExpireAt<Date.now()){
    return res.json({success:false,message:"OTP expired"});
 }
    const hashedPassword=await bcrypt.hash(newPassword,10);
    user.password=hashedPassword;
    user.resetOtp='';
    user.resetOtpExpireAt=0;
    await user.save();
    res.json({success:true,message:"Password reset successful"});

}
catch(error){
    res.json({success:false,message: error.message});
}
}