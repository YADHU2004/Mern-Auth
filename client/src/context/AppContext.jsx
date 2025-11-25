/*import {createContext, useState} from "react";
import { toast } from "react-toastify";
import axios from "axios";
import { useEffect } from "react";

export const AppContext=createContext();

export const AppContextProvider=(props)=>{
  const backendUrl=import.meta.env.VITE_BACKEND_URL;
  const [isLoggedin, setIsLogin]=useState(false);
  const [userData, setUserData]=useState(null);
  const getAuthState=async()=>{
    try{
     const {data}=await axios.get(backendUrl + '/api/auth/is-Auth')
     if(data.success){
        setIsLogin(true);
        getUserData();
     }else{
        setIsLogin(false);
     }
    }
    catch(error){
      toast.error(error.message);
    }
  }
  const getUserData=async()=>{
    try{
     const {data} = await axios.get(backendUrl + '/api/user/data')
     data.success ? setUserData(data.userData): toast.error(data.message);
    }
    catch(error){
    toast.error(error.message);
    }
  }
  useEffect(()=>{
    getAuthState();
  },[])
    const value={
        backendUrl,
        isLoggedin, setIsLogin,
        userData,setUserData,
        getUserData
    }
  return(
    <AppContext.Provider value={value}>
      {props.children}
    </AppContext.Provider>
  )

}*/
// src/context/AppContext.jsx

import { createContext, useState, useEffect } from "react";
import { toast } from "react-toastify";
import axios from "axios";

export const AppContext = createContext();

export const AppContextProvider = (props) => {
  const backendUrl = import.meta.env.VITE_BACKEND_URL;

  const [isLoggedin, setIsLogin] = useState(false);
  const [userData, setUserData] = useState(null);

  // ✅ Fetch logged-in user's data
  const getUserData = async () => {
    try {
      const { data } = await axios.get(backendUrl + "/api/user/data", {
        withCredentials: true,
        headers: {
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
          Expires: "0",
        },
        params: { t: Date.now() }, // bust cache
      });

      console.log("getUserData response:", data);

      if (data?.success && data.userData) {
        setUserData(data.userData); // { name: "anakin", ... }
        setIsLogin(true);
        return data.userData;
      } else {
        setUserData(null);
        setIsLogin(false);
        if (data?.message) toast.error(data.message);
        return null;
      }
    } catch (error) {
      console.error("getUserData error:", error);
      const msg =
        error.response?.data?.message ||
        error.message ||
        "Something went wrong while fetching user";
      toast.error(msg);
      setUserData(null);
      setIsLogin(false);
      return null;
    }
  };

  // ✅ Check auth state on app load
  const getAuthState = async () => {
    try {
      const { data } = await axios.get(backendUrl + "/api/auth/is-Auth", {
        withCredentials: true,
        headers: {
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
          Expires: "0",
        },
        params: { t: Date.now() }, // bust cache
      });

      console.log("getAuthState response:", data);

      if (data?.success) {
        setIsLogin(true);
        await getUserData(); // also load user details
      } else {
        setIsLogin(false);
        setUserData(null);
      }
    } catch (error) {
      console.error("getAuthState error:", error);
      const msg =
        error.response?.data?.message ||
        error.message ||
        "Something went wrong while checking auth";
      toast.error(msg);
      setIsLogin(false);
      setUserData(null);
    }
  };

  // ✅ Run once on mount
  useEffect(() => {
    getAuthState();
  }, [backendUrl]);

  const value = {
    backendUrl,
    isLoggedin,
    setIsLogin,
    userData,
    setUserData,
    getUserData,
  };

  return (
    <AppContext.Provider value={value}>
      {props.children}
    </AppContext.Provider>
  );
};


