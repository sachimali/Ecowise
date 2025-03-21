import React from "react";

export default function NotFound() {
  return (
    <div>
      <div className="grid py-10 place-content-center bg-white px-4">
        <div className="text-center">
          
          <img className="mx-auto h-56 w-auto text-black sm:h-64" src="src\assets\caught.jpeg" alt="" srcset="" />

          <h1 className="mt-6 text-2xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            You are caught up!
          </h1>

          <p className="mt-4 text-gray-500">
            There are currently no pending requests.
          </p>
        </div>
      </div>
    </div>
  );
}
