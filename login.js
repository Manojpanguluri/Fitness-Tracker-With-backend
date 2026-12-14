const form = document.getElementById("loginForm");
form.addEventListener("submit", async event => {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;
  try {
    await api(button.value, {email: form.elements.email.value, password: form.elements.password.value});
    location.replace("index.html");
  } catch (error) {
    document.getElementById("message").textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
