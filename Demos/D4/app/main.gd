## Engine adapter: keeps the clock, passes keys to the Session, and draws what it holds.
## It never decides rules: those live in core/session.gd.
extends Node3D

enum ScreenState { TITLE, PLAYING, GAME_OVER }

const GRID := Vector2i(30, 30)  # your call: bigger grids make the dragon feel finer
const TICK_SECONDS := 0.1
const CAMERA_OFFSET := Vector3(0, 11, 7.5)  # above and behind the head
const DIRECTIONS := {
	"ui_up": Vector2i.UP,
	"ui_down": Vector2i.DOWN,
	"ui_left": Vector2i.LEFT,
	"ui_right": Vector2i.RIGHT,
}

var session: Session
var meshes := {}  # kit piece name -> Mesh, shared by everything that shows it (Flyweight)
var sounds := {}  # sound name -> AudioStreamPlayer
var segments: Array[MeshInstance3D] = []
var camera := Camera3D.new()
var food_nodes: Array[MeshInstance3D] = []
var screens := Screens.new()
var powerup := MeshInstance3D.new()
var invincible: StandardMaterial3D
var _shown_powerup_kind: String = Powerups.NONE
var _stage: Node3D
var _state := ScreenState.TITLE
var _clock := 0.0


func _ready() -> void:
	meshes = Stage.load_kit()
	_load_sounds()
	add_child(camera)
	add_child(screens)
	powerup.mesh = meshes["food"]
	powerup.scale = Vector3.ONE * 1.25
	add_child(powerup)
	invincible = _make_invincible_overlay()
	_start_run()
	_state = ScreenState.TITLE
	screens.show_title()


func _start_run() -> void:
	if is_instance_valid(_stage):
		_stage.queue_free()
		_stage = null
	for segment in segments:
		if is_instance_valid(segment):
			segment.queue_free()
	segments.clear()

	_clock = 0.0
	session = Session.new(GRID)
	session.ate.connect(func(_cell): sounds["eat"].play())
	session.powered.connect(func(_powerup): sounds["power"].play())
	session.died.connect(func(_reason): sounds["crash"].play())
	_build_stage()
	_draw_food()
	ready_powerup()
	_draw_dragon()


func _draw_food() -> void:
	while food_nodes.size() < session.foods.size():
		var node := MeshInstance3D.new()
		node.mesh = meshes["food"]
		add_child(node)
		food_nodes.append(node)
	for i in food_nodes.size():
		var node := food_nodes[i]
		node.visible = i < session.foods.size()
		if node.visible:
			node.position = _center(session.foods[i])


func ready_powerup() -> void:
	powerup.visible = session.has_powerup()

	if not powerup.visible:
		return

	powerup.position = _center(session.powerup_location)
	if session.powerup_kind != _shown_powerup_kind:
		var color := Color.html(str(Powerups.effect(session.powerup_kind, "color")))
		var material := StandardMaterial3D.new()
		material.albedo_color = color
		material.emission_enabled = true
		material.emission = color
		material.emission_energy_multiplier = 0.7
		powerup.material_override = material
		_shown_powerup_kind = session.powerup_kind


## Input arrives as events, so even a tap shorter than one frame is never missed.
func _unhandled_input(event: InputEvent) -> void:
	if _state == ScreenState.PLAYING:
		for action in DIRECTIONS:
			if event.is_action_pressed(action):
				session.dragon.turn(DIRECTIONS[action])
	elif event.is_action_pressed("ui_accept"):
		_start_run()
		_state = ScreenState.PLAYING
		screens.hide_all()


func _process(delta: float) -> void:
	if _state == ScreenState.PLAYING:
		_clock += delta
		while _clock >= TICK_SECONDS / session.speed_multiplier:
			_clock -= TICK_SECONDS / session.speed_multiplier
			session.tick()
			_draw_food()
			ready_powerup()
			_draw_dragon()
			if session.game_over:
				_state = ScreenState.GAME_OVER
				screens.show_game_over(session.score)
				break
	_follow(delta)


func _make_invincible_overlay() -> StandardMaterial3D:
	var color := Color.html(str(Powerups.effect("invincible", "color")))
	var material := StandardMaterial3D.new()
	material.albedo_color = Color(color, 0.5)
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.emission_enabled = true
	material.emission = color
	return material


## Sky, light, and tiles live in app/stage.gd; the camera follows the head.
func _build_stage() -> void:
	_stage = Stage.new(session.board.tiles, meshes)
	add_child(_stage)
	camera.position = _center(session.dragon.body[0]) + CAMERA_OFFSET


## Ease toward the head each frame, so the camera glides while the dragon steps.
func _follow(delta: float) -> void:
	var target := _center(session.dragon.body[0]) + CAMERA_OFFSET
	camera.position = camera.position.lerp(target, 1 - exp(-3 * delta))
	camera.look_at(camera.position - CAMERA_OFFSET)


func _draw_dragon() -> void:
	var body := session.dragon.body
	while segments.size() < body.size():
		var segment := MeshInstance3D.new()
		add_child(segment)
		segments.append(segment)
	var placed := Kit.layout(body)
	for i in segments.size():
		var segment := segments[i]
		segment.visible = i < body.size()
		if not segment.visible:
			continue
		if not session.self_collision:
			segment.material_overlay = invincible
		else:
			segment.material_overlay = null
		var cell := body[i]
		segment.mesh = meshes[Kit.Piece.keys()[placed[i][0]].to_lower()]
		segment.position = _center(cell)
		segment.rotation.y = placed[i][1] * PI / 2


func _center(cell: Vector2i) -> Vector3:
	return Vector3(cell.x + 0.5, 0, cell.y + 0.5)


## sfx/*. wav come from tools/build_sfx.py
func _load_sounds() -> void:
	for sound_name in ["eat", "power", "crash"]:
		var player := AudioStreamPlayer.new()
		player.stream = load("res://sfx/%s.wav" % sound_name)
		add_child(player)
		sounds[sound_name] = player
