const http = require('http');

async function testFetch() {
    try {
        console.log("Logging in...");
        const loginRes = await fetch('http://localhost:8080/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'Jay', password: '123' })
        });

        let token = null;
        if (loginRes.ok) {
            const logData = await loginRes.json();
            token = logData.token;
            console.log("Token retrieved: ", token.substring(0, 15) + "...");
        } else {
            console.log("Login Failed: ", loginRes.status);

            // Attempt registration
            console.log("Attempting registration...");
            const regRes = await fetch('http://localhost:8080/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: 'Jay', password: '123', email: 'jay@test.com' })
            });
            console.log("Reg Status:", regRes.status);
            return;
        }

        console.log("Fetching claims...");
        const claimsRes = await fetch('http://localhost:8080/api/claims', {
            method: 'GET',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        console.log("Claims status:", claimsRes.status);
        const text = await claimsRes.text();
        console.log("Claims body:", text);

    } catch (err) {
        console.error("Test execution failed:", err);
    }
}

testFetch();
