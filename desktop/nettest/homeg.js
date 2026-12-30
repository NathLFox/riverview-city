(async()=>{const was=localStorage.getItem('rv-city');localStorage.removeItem('rv-city');await new Promise(f=>setTimeout(f,1500));return was})()
