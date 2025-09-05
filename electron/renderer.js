const information = document.getElementById('info');
information.innerText =
 `this app uses Chrome (v${versions.chrome()}), Node.js (v${versions.node()}), Electron (v${versions.electron()})`;

 const func = async () => {
    const response = await window.versions.ping();
    console.log(response);
 };

 func();