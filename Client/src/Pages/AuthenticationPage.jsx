import React from "react";

import { Outlet } from "react-router-dom";

import { HelmetProvider } from "react-helmet-async";

function Login() {
  return (
    <>
      <Outlet />
    </>
  );
}

export default Login;
