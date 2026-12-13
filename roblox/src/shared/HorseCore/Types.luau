--!strict
--[[
	Typerna som resten av systemet talar i.

	Poängen med att ha dem här: controllern rör aldrig ett MeshPart, ett
	Bone eller ett AnimationTrack direkt. Den ser bara Rig, Intent och
	State. Det är det som gör att hästmodellen går att byta ut utan att
	ridlogiken skrivs om.
]]

export type GaitName = "halt" | "walk" | "trot" | "canter" | "gallop"

export type State =
	"Idle" | "Walk" | "Trot" | "Canter" | "Gallop"
	| "Jump" | "Landing" | "Stopping" | "BackingUp" | "TurningInPlace"

--[[ Vad ryttaren ber om. Aldrig ett kommando — hästen förhandlar. ]]
export type Intent = {
	forward: number,     -- -1..1, tempot INOM gångartens band (spak/pad)
	steer: number,       -- -1..1, vänster..höger
	gaitUp: boolean,     -- DRIV: ett steg upp i trappan, impuls
	gaitDown: boolean,   -- BROMS: ett steg ned; ur halt är det rygga
	--[[ `gaitTo` ÄR BORTA (arkitekturbeslut 2026-09-17). Fältet bar
	     pekytans namngivna gångartsknappar: en begäran om en PLATS i
	     trappan i stället för ett steg i den. Panelen är riven och
	     trappan stegas nu bara av `gaitUp`/`gaitDown` — DRIV och BROMS —
	     från alla tre inmatningsslagen. En avsikt mindre, inte en avsikt
	     flyttad. ]]
	jump: boolean,
	--[[ G02-B punkt 1: TYGELN och PARADEN som egna avsikter.

	     `rein` är kontakten ryttaren håller, 0 lös … 1 tagen. Den är
	     analog med flit: på gamepad ligger den på en riktig trigger, så
	     halva utslaget ger halv kontakt. Yttertygelstödet — och därmed
	     hästens balans i svängen — hänger på den.

	     `parad` är halvhalten som EGEN signal, inte tre hjälper som
	     knuffas samtidigt. Kanalen är en impuls: flanken uppåt startar
	     förloppet, och att hålla knappen ger inte en oändlig parad.

	     Båda är valfria i typen så att äldre anropare (specar,
	     autopilot) inte behöver skrivas om för att kompilera; de läses
	     med `or 0`. ]]
	rein: number?,
	parad: number?,
	--[[ Sitsen: −1 lätt (avlastad), 0 normal, 1 djup. Analog på vänster
	     avtryckare. Den är hästens balansmodifierare i en båge — se
	     SVAR.BALANS_VIKT. ]]
	seat: number?,
}

--[[ Hästens rörelsetillstånd. Simuleras hos den som äger nätverket. ]]
export type Locomotion = {
	speed: number,       -- m/s framåt, negativ vid backning
	heading: number,     -- radianer, world Y
	turnRate: number,    -- rad/s, filtrerad
	lean: number,        -- radianer roll, positiv = lutar in i högersväng
	gait: GaitName,
	targetGait: GaitName,
	state: State,
	phase: number,       -- 0..1 inom gångartens cykel, driver ljud och damm
	--[[ #264: samma framsteg utan modulo (cykler + fas). Ljudet räknar
	     slag ur den, så att en lång bildruta inte tappar hela cykler. ]]
	fasLopande: number?,
	--[[ Ryggar hon just nu? (#233, ryggningsljudet.)

	     Rygga har ingen egen gångartsrad — hon ryggar i HALT, och `gait`
	     ska fortsätta läsa "halt" för animation, kamera och serverns
	     validering. Pinnen bars därför bara av `MovementController`s egna
	     `self.ryggar`, och presentationslagren kunde inte se den.

	     Fältet är INTE en andra gångartssanning: det speglar exakt den
	     `reverse` som driver den faktiska rörelsen i samma bildruta, och
	     den är i sin tur reconcilad mot serverns replikerade `Ryggar`.
	     Ett ställe räknar, resten läser. ]]
	ryggar: boolean,
	faltRedo: boolean?, faltDrar: boolean?, fyrsprang: boolean?,
	--[[ #264 GAIT_READABILITY_AND_UGNETA: varvet på ridbanan ("left" /
	     "right", nil utanför banan) och galoppens ledande sida, vald när
	     galoppen började. Räknas i `MovementController`; ben, ljud och
	     ryttare läser. ]]
	varv: string?,
	lead: string?,
	valdFattning: string?,
	valdSits: string?,
	seatAxis: number?,
	airborne: boolean,
	grounded: boolean,
	slope: Vector3,      -- markens normal, utjämnad
	stamina: number,     -- 0..MaxStamina
	--[[ G02-B punkt 2: hästens svar. Valfria i typen eftersom en rig som
	     stegas av en äldre spec inte fyller dem; Telemetri deklarerar de
	     som saknar källa. ]]
	balans: number?,
	energi: number?,
	mjukhet: number?,
	spanning: number?,
	fokus: number?,
	svarstid: number?,
	beddGangart: GaitName?,
	paradKvalitet: number?,
}

--[[ Hästmodellen, upplöst till det systemet behöver. Allt utom model,
     root och animator får saknas. ]]
export type Rig = {
	model: Model,
	root: BasePart,
	animator: Animator,
	humanoid: Humanoid?,
	controller: AnimationController?,
	rootJoint: Motor6D?,             -- bär lutningen i svängar
	--[[ #162: ryttarlutningen har sin EGEN led. Förut lades den på `seat`,
	     som är en Roblox `Seat` — en BasePart utan `C0`. Den raden hade
	     kastat på första ridbildrutan mot en riktig rigg, och syntes inte
	     eftersom rider.spec stubbade sätet som en led. Sätet är en sits;
	     leder är leder. ]]
	riderJoint: Motor6D?,            -- bär ryttarens lutning, om riggen har en
	seat: Seat?,
	attachments: { [string]: Attachment },
	bones: { [string]: Bone },
	stats: Configuration?,
	gaitConfig: Configuration?,
	animConfig: Configuration?,
}

return nil
