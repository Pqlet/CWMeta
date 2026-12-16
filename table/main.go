//go:build js && wasm

// The browser owns rules and text shaping. Ebitengine owns the texture cache,
// layer order, hit tests, animation clock and GPU composition for table C.
package main

import (
	"encoding/json"
	"math"
	"syscall/js"

	"github.com/hajimehoshi/ebiten/v2"
)

type sprite struct {
	Key                      string
	ID                       int
	X, Y, W, H, Angle, Alpha float64
	DX, DY, MS, Lift         float64
	FrameW, FrameH, Light    float64
	Effect                   string
}

type table struct {
	images              map[string]*ebiten.Image
	base, overlay       []sprite
	scale, start, stamp float64
	frame, front        int
	ready               bool
}

func (t *table) Layout(width, height int) (int, int) {
	t.scale = math.Min(2, js.Global().Get("devicePixelRatio").Float())
	return max(1, int(float64(width)*t.scale)), max(1, int(float64(height)*t.scale))
}

func now() float64             { return js.Global().Get("performance").Call("now").Float() }
func (t *table) Update() error { return nil }

func (t *table) draw(dst *ebiten.Image, items []sprite, elapsed float64) {
	for _, s := range items {
		img := t.images[s.Key]
		if img == nil || s.Alpha <= 0 {
			continue
		}
		x, y, opacity, scale := s.X, s.Y-s.Lift, s.Alpha, 1.0
		if s.MS > 0 {
			f := math.Min(1, math.Max(0, elapsed/s.MS))
			k := math.Pow(1-f, 3)
			switch s.Effect {
			case "rise":
				y -= s.DY * f
				opacity *= 1 - f*f
			case "fall":
				opacity *= k
				scale -= .24 * (1 - k)
			case "enter":
				scale -= .3 * k
				opacity *= 1 - k
			case "attack":
				p := math.Sin(math.Pi * f)
				x += s.DX * p
				y += s.DY * p
				scale += .08 * p
			default:
				x += s.DX * k
				y += s.DY * k
			}
		}
		if opacity < .002 {
			continue
		}
		w, h := float64(img.Bounds().Dx()), float64(img.Bounds().Dy())
		// Card textures extend beyond the face to leave room for the glow.
		if s.FrameW > 0 {
			s.W, s.H = s.FrameW, s.FrameH
		}
		var opt ebiten.DrawImageOptions
		if s.Light > 0 && s.Light != 1 {
			b := float32(s.Light)
			opt.ColorScale.Scale(b, b, b, 1)
		}
		opt.GeoM.Translate(-w/2, -h/2)
		opt.GeoM.Scale(s.W*scale*t.scale/w, s.H*scale*t.scale/h)
		if s.Angle != 0 {
			opt.GeoM.Rotate(s.Angle)
		}
		opt.GeoM.Translate(x*t.scale, y*t.scale)
		opt.ColorScale.ScaleAlpha(float32(opacity))
		opt.Filter = ebiten.FilterLinear
		dst.DrawImage(img, &opt)
	}
}

func (t *table) Draw(screen *ebiten.Image) {
	if !t.ready {
		t.ready = true
		t.bind()
		js.Global().Call("engineReady")
	}
	t.frame++
	elapsed := now() - t.start
	if i := t.front; i >= 0 {
		// Put the hovered face above its neighbours, below the preview.
		t.draw(screen, t.base[:i], elapsed)
		t.draw(screen, t.base[i+1:], elapsed)
		t.draw(screen, t.base[i:i+1], elapsed)
	} else {
		t.draw(screen, t.base, elapsed)
	}
	t.draw(screen, t.overlay, 0)
	if t.stamp != 0 {
		js.Global().Call("painted", t.stamp)
		t.stamp = 0
	}
}

func (t *table) hit(x, y float64) int {
	for i := len(t.base) - 1; i >= 0; i-- {
		s := t.base[i]
		if s.ID == 0 {
			continue
		}
		dx, dy := x-s.X, y-s.Y
		sn, cs := math.Sincos(s.Angle)
		if math.Abs(dx*cs+dy*sn) <= s.W/2 && math.Abs(dy*cs-dx*sn) <= s.H/2 {
			return s.ID
		}
	}
	return 0
}

func unpack(v js.Value, dst *[]sprite) {
	// json.Unmarshal reuses the backing array including optional fields.
	clear(*dst)
	if err := json.Unmarshal([]byte(v.String()), dst); err != nil {
		panic(err)
	}
}

func (t *table) bind() {
	api := js.Global().Get("Object").New()
	bind := func(name string, fn func([]js.Value) any) {
		api.Set(name, js.FuncOf(func(_ js.Value, a []js.Value) any { return fn(a) }))
	}
	bind("upload", func(a []js.Value) any {
		key := a[0].String()
		w, h := a[1].Int(), a[2].Int()
		pix := make([]byte, 4*w*h)
		js.CopyBytesToGo(pix, a[3])
		for i := 3; i < len(pix); i += 4 {
			alpha := uint32(pix[i])
			if alpha == 255 {
				continue
			}
			for c := i - 3; c < i; c++ {
				pix[c] = byte((uint32(pix[c])*alpha + 127) / 255)
			}
		}
		img := ebiten.NewImage(w, h)
		img.WritePixels(pix)
		t.images[key] = img
		return nil
	})
	bind("drop", func(a []js.Value) any {
		k := a[0].String()
		if img := t.images[k]; img != nil {
			img.Deallocate()
			delete(t.images, k)
		}
		return nil
	})
	bind("commit", func(a []js.Value) any {
		unpack(a[0], &t.base)
		t.front = -1
		t.start = now()
		return nil
	})
	bind("overlay", func(a []js.Value) any {
		unpack(a[0], &t.overlay)
		t.stamp = a[1].Float()
		return nil
	})
	// Keep hit testing in the original card slots while the hand moves.
	bind("lift", func(a []js.Value) any {
		id := a[0].Int()
		for i := range t.base {
			if t.base[i].ID == id {
				t.base[i].Lift = a[1].Float()
				t.base[i].Light = a[3].Float()
				if a[2].Bool() {
					t.front = i
				} else if t.front == i {
					t.front = -1
				}
				break
			}
		}
		return nil
	})
	bind("hit", func(a []js.Value) any { return t.hit(a[0].Float(), a[1].Float()) })
	bind("frames", func(a []js.Value) any { return t.frame })
	js.Global().Set("goTable", api)
}

func main() {
	ebiten.SetRunnableOnUnfocused(true)
	g := &table{images: make(map[string]*ebiten.Image), front: -1}
	err := ebiten.RunGameWithOptions(g, &ebiten.RunGameOptions{ScreenTransparent: true, SingleThread: true})
	if err != nil {
		panic(err)
	}
}
