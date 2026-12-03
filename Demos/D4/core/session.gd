## One run at the game: the board and the dragon on it, from the first tick until the
## run ends. Rules that involve more than the dragon (food, score, what the dragon can
## run into) belong here, so Dragon stays about movement and app/ only draws.
class_name Session
extends RefCounted

var board: Board
var dragon: Dragon
var food_location: Vector2i
var powerup_location := Vector2i(-1, -1)
var powerup_kind := Powerups.NONE
var active_powerup := Powerups.NONE
var powerup_ticks_left := 0
# var powerup_location: Vector2i
# var active_powerup := {}
# var powerup_ticks_left := 0
# var speed_multiplier := 1.0
# var score_multiplier := 1
var score := 0
var game_over := false

var speed_multiplier: float:
	get:
		return float(Powerups.effect(active_powerup, "speed_multiplier"))

var score_multiplier: int:
	get:
		return int(Powerups.effect(active_powerup, "score_multiplier"))

var _rng := RandomNumberGenerator.new()


func _init(grid_size: Vector2i) -> void:
	board = Board.bordered(grid_size)
	dragon = Dragon.new(grid_size)
	_rng.seed = 1

	place_food()
	# place_powerup()


func place_food() -> void:
	var available_cells: Array[Vector2i] = []

	for x in board.size.x:
		for y in board.size.y:
			var cell := Vector2i(x, y)
			if !(cell in dragon.body) and !(board.is_solid(cell)):
				available_cells.append(cell)

	if available_cells.is_empty():
		return

	var index := _rng.randi_range(0, available_cells.size() - 1)
	food_location = available_cells[index]

# func place_powerup() -> void:
# 	var available_cells: Array[Vector2i] = []
# 	for x in board.size.x:
# 		for y in board.size.y:
# 			var cell := Vector2i(x, y)
# 			if not cell in dragon.body and not board.is_solid(cell) and cell != food_location:
# 				available_cells.append(cell)
# 	if available_cells.is_empty():
# 		return
# 	var index := _rng.randi_range(0, available_cells.size() -1)
# 	powerup_location = available_cells[index]
#
## One step of the rules. TODO for D4: food, growth, and collisions with the dragon's
## own body and with solid tiles (board.is_solid). Each needs the dragon and something
## else, which is why they go here rather than in Dragon.tick.


func tick() -> void:
	if game_over:
		return
	var powerup_was_active := powerup_ticks_left > 0
	dragon.tick()
	var head: Vector2i = dragon.body[0]
	if board.is_solid(head) or dragon.body.slice(1).has(head):
		game_over = true
		return
	if head == food_location:
		dragon.grow()
		score += score_multiplier
		score += 1 # * score_multiplier
		place_food()
	if has_powerup() and head == powerup_location:
		activate_powerup(powerup_kind)
		powerup_location = Vector2i(-1, -1)
		powerup_kind = Powerups.NONE
		place_powerup()
	elif powerup_was_active:
		_count_down_powerup()
	# if has_powerup and head == powerup_location:
	# 	var chosen: Dictionary = Powerups.POWERUPS[_rng.randi_range(0, Powerups.POWERUPS.size() -1)]
	# 	active_powerup = chosen
	# 	powerup_ticks_left = 50
	# 	has_powerup = false
	# 	powerup_location = Vector2i(-1, -1)
	#
	# 	speed_multiplier = 1.0
	# 	score_multiplier = 1
	#
	# 	match chosen.get ("name", ""):
	# 		"speed":
	# 			speed_multiplier = float(chosen.get("factor", 2.0))
	# 		"twoTimes":
	# 			score_multiplier = int(chosen.get("factor", 2.0))
	#
	# if powerup_ticks_left > 0:
	# 	powerup_ticks_left -= 1
	# 	if powerup_ticks_left == 0:
	# 		active_powerup = {}
	# 		speed_multiplier = 1.0
	# 		score_multiplier = 1
