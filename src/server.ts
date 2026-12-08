import app from "./app";
import { initDB } from "./db";
import config from './config/index';


const main= async()=>{
    await initDB();
    app.listen(config.port, () => {
  console.log(`Example App Run on PORT ${config.port}`);
});
}

main();