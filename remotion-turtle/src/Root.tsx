import "./index.css";
import { Composition } from "remotion";
import { TurtleComposition } from "./Composition";

export const RemotionRoot: React.FC = () => {
	return (
		<>
			<Composition
				id="SeaTurtle"
				component={TurtleComposition}
				durationInFrames={300}
				fps={30}
				width={1280}
				height={720}
			/>
		</>
	);
};
