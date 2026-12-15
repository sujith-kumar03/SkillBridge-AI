import Planner from './Planner'
import {chatGPTSignInPath,chatGPTSignOutPath} from './chatgpt-auth'
export default function Home(){return <Planner signIn={chatGPTSignInPath('/')} signOut={chatGPTSignOutPath('/')}/>}
