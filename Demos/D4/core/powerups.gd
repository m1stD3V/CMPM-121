class_name Powerups

const NONE := ""
const POWERUPS := {
	"speed": {"duration": 60, "speed_multiplier": 2.0, "score_multiplier": 1, "color": "#40e0ff"},
	"twoTimes":
	{"duration": 60, "speed_multiplier": 1.0, "score_multiplier": 2, "color": "#ffd23f"},
	"invincible":
	{
		"duration": 60,
		"speed_multiplier": 1.0,
		"score_multiplier": 1,
		"color": "#005eeb",
		"self_collision": false
	},
	"addfood":
	{
		"duration": 0,
		"speed_multiplier": 1.0,
		"score_multiplier": 1,
		"color": "#17b04a",
		"food_spawn": 5,
	}
}

const DEFAULT_EFFECTS := {
	"duration": 0,
	"speed_multiplier": 1.0,
	"score_multiplier": 1,
	"color": "#ffffff",
	"self_collision": true,
	"food_spawn": 0
}


static func effect(name: String, key: String) -> Variant:
	var row: Dictionary = POWERUPS.get(name, {})
	return row.get(key, DEFAULT_EFFECTS.get(key))


static func duration(name: String) -> int:
	return int(effect(name, "duration"))


static func get_random_powerup(rng: RandomNumberGenerator) -> String:
	var kinds := POWERUPS.keys()
	if kinds.is_empty():
		return NONE
	return str(kinds[rng.randi_range(0, kinds.size() - 1)])
