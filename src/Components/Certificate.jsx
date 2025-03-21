import React, { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

function Receipt() {
  const navigate = useNavigate();
  const location = useLocation();
  const formData = location.state?.formData || {};
  const userProps = location.state?.userProps || {};
  const campaignProps = location.state?.campaignProps || {};

  // Destructure the userProps and campaignProps objects as needed
  const { firstName, lastName } = userProps;
  const { campaignTitle, city, date, hostName } = campaignProps;

  useEffect(() => {
    window.print();
    navigate("/profile");
    const handleAfterPrint = () => {
      window.removeEventListener("afterprint", handleAfterPrint);
    };

    window.addEventListener("afterprint", handleAfterPrint);
    return () => {
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, [navigate]);

  useEffect(() => {
    // console.log('Received Props:', userProps, campaignProps);
  }, [userProps, campaignProps]);

  return (
    <div className="Receipt">
      {/* Your enhanced JSX code */}
      <section className=" border border-green-500  p-8 px-10 max-w-2xl mx-auto my-12 bg-white shadow-lg">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-green-700">
            Certificate of Appreciation
          </h2>
          <p className="mt-4 text-gray-500">is proudly presented to </p>
          <p className="mt-2 text-gray-700 font-semibold">
            {firstName} {lastName}
          </p>
          <p className="mt-2 text-gray-500">
            for volunteering for {campaignTitle}
          </p>
          <p className="mt-2 text-gray-500">
            held at {city} on {date}
          </p>
        </div>

        <div>
          <p className="mt-6 text-gray-500 italic text-center">
            "In grateful appreciation for your dedication and valuable
            contribution as a volunteer."
          </p>
        </div>

        <div className="mt-8 text-center">
          <div className="inline-block border border-green-700 bg-green-700 rounded px-8 py-3 text-sm font-medium text-white transition focus:outline-none focus:ring focus:ring-green-500">
            Hosted by {hostName}
          </div>
        </div>

        {/* Logo section */}
        <div className="mt-8 flex justify-center items-center">
          
          <p>EcoWise</p>
        </div>
      </section>
    </div>
  );
}

export default Receipt;
