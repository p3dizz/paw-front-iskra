import {defineConfig} from 'vite'
import {readFileSync} from 'node:fs'
const {PAW_CERT,PAW_KEY}=process.env
export default defineConfig({
  base:'./',
  server:{https:PAW_CERT&&PAW_KEY?{cert:readFileSync(PAW_CERT),key:readFileSync(PAW_KEY)}:undefined},
  build:{rolldownOptions:{output:{codeSplitting:{groups:[{name:'physics',test:/rapier3d-compat/},{name:'render',test:/node_modules[\\/]three/}]}}}}
})
