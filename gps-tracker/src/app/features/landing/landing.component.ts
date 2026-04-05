import { Component, OnInit, OnDestroy, AfterViewInit, ViewChild, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import * as THREE from 'three';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, ButtonModule, RippleModule],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss'
})
export class LandingComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('globeCanvas', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;

  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private globe!: THREE.Mesh;
  private atmosphere!: THREE.Mesh;
  private particles!: THREE.Points;
  private animationId: number = 0;
  private mouseX = 0;
  private mouseY = 0;

  features = [
    {
      icon: 'pi pi-link',
      title: 'Generate a Link',
      description: 'Create a unique tracking link in one click. Set expiry, usage limits, and share via any platform.',
      visible: false
    },
    {
      icon: 'pi pi-share-alt',
      title: 'Share It Anywhere',
      description: 'Send via WhatsApp, SMS, email, or any messaging app. Recipients need zero setup — just a browser.',
      visible: false
    },
    {
      icon: 'pi pi-map-marker',
      title: 'Watch Live',
      description: 'See their location appear on your map in real-time. Accurate GPS coordinates streamed every 5 seconds.',
      visible: false
    }
  ];

  constructor(private router: Router) {}

  ngOnInit(): void {}

  ngAfterViewInit(): void {
    this.initThreeJS();
    this.animate();
    this.setupScrollObserver();
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animationId);
    this.renderer?.dispose();
  }

  @HostListener('window:resize')
  onResize(): void {
    if (!this.camera || !this.renderer || !this.canvasRef) return;
    const container = this.canvasRef.nativeElement.parentElement!;
    const w = container.clientWidth;
    const h = container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    this.mouseX = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouseY = (event.clientY / window.innerHeight) * 2 - 1;
  }

  private initThreeJS(): void {
    const container = this.canvasRef.nativeElement.parentElement!;
    const w = container.clientWidth;
    const h = container.clientHeight;

    // Scene
    this.scene = new THREE.Scene();

    // Camera
    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 1000);
    this.camera.position.z = 5;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvasRef.nativeElement,
      antialias: true,
      alpha: true
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);

    // Globe
    this.createGlobe();
    this.createAtmosphere();
    this.createParticles();
    this.createStars();

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x14B8A6, 0.3);
    this.scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0x14B8A6, 2, 100);
    pointLight.position.set(5, 3, 5);
    this.scene.add(pointLight);

    const backLight = new THREE.PointLight(0x06B6D4, 1.5, 100);
    backLight.position.set(-5, -3, -5);
    this.scene.add(backLight);
  }

  private createGlobe(): void {
    const geometry = new THREE.SphereGeometry(1.5, 64, 64);

    // Custom shader material for dark globe with glowing grid
    const material = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        color1: { value: new THREE.Color(0x0F172A) },
        color2: { value: new THREE.Color(0x14B8A6) },
        glowColor: { value: new THREE.Color(0x06B6D4) }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          vPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform vec3 color1;
        uniform vec3 color2;
        uniform vec3 glowColor;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;

        void main() {
          // Create latitude/longitude grid
          float lat = abs(sin(vUv.y * 3.14159 * 12.0));
          float lon = abs(sin(vUv.x * 3.14159 * 24.0));

          float gridLat = smoothstep(0.96, 1.0, lat);
          float gridLon = smoothstep(0.96, 1.0, lon);
          float grid = max(gridLat, gridLon);

          // Animate a pulse along the grid
          float pulse = sin(time * 0.5 + vUv.x * 10.0 + vUv.y * 10.0) * 0.5 + 0.5;

          // Base dark color with grid lines
          vec3 baseColor = mix(color1, color2, grid * (0.6 + pulse * 0.4));

          // Add rim lighting effect
          float rimLight = 1.0 - max(dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0);
          rimLight = pow(rimLight, 3.0);
          baseColor += glowColor * rimLight * 0.5;

          // Fresnel edge glow
          float fresnel = pow(1.0 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 4.0);
          baseColor += color2 * fresnel * 0.3;

          gl_FragColor = vec4(baseColor, 1.0);
        }
      `,
      transparent: false
    });

    this.globe = new THREE.Mesh(geometry, material);
    this.scene.add(this.globe);
  }

  private createAtmosphere(): void {
    const geometry = new THREE.SphereGeometry(1.65, 64, 64);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        glowColor: { value: new THREE.Color(0x14B8A6) }
      },
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.7 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
          gl_FragColor = vec4(glowColor, intensity * 0.6);
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true
    });

    this.atmosphere = new THREE.Mesh(geometry, material);
    this.scene.add(this.atmosphere);
  }

  private createParticles(): void {
    const count = 300;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    const tealColor = new THREE.Color(0x14B8A6);
    const cyanColor = new THREE.Color(0x06B6D4);

    for (let i = 0; i < count; i++) {
      // Position particles in a sphere around the globe
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const radius = 2.0 + Math.random() * 1.5;

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const color = Math.random() > 0.5 ? tealColor : cyanColor;
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;

      sizes[i] = Math.random() * 3 + 1;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.PointsMaterial({
      size: 0.03,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true
    });

    this.particles = new THREE.Points(geometry, material);
    this.scene.add(this.particles);
  }

  private createStars(): void {
    const count = 1500;
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 100;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 100;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 100;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      size: 0.05,
      color: 0xffffff,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true
    });

    const stars = new THREE.Points(geometry, material);
    this.scene.add(stars);
  }

  private animate(): void {
    this.animationId = requestAnimationFrame(() => this.animate());

    const time = performance.now() * 0.001;

    // Rotate globe
    if (this.globe) {
      this.globe.rotation.y += 0.002;
      this.globe.rotation.x = this.mouseY * 0.1;
      (this.globe.material as THREE.ShaderMaterial).uniforms['time'].value = time;
    }

    // Rotate atmosphere
    if (this.atmosphere) {
      this.atmosphere.rotation.y += 0.001;
    }

    // Rotate particles
    if (this.particles) {
      this.particles.rotation.y += 0.001;
      this.particles.rotation.x = Math.sin(time * 0.2) * 0.05;
    }

    // Subtle camera movement based on mouse
    if (this.camera) {
      this.camera.position.x += (this.mouseX * 0.3 - this.camera.position.x) * 0.02;
      this.camera.position.y += (-this.mouseY * 0.3 - this.camera.position.y) * 0.02;
      this.camera.lookAt(0, 0, 0);
    }

    this.renderer.render(this.scene, this.camera);
  }

  private setupScrollObserver(): void {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const index = parseInt(entry.target.getAttribute('data-index') || '0', 10);
            setTimeout(() => {
              this.features[index].visible = true;
            }, index * 200);
          }
        });
      },
      { threshold: 0.2 }
    );

    // Delay to let DOM render
    setTimeout(() => {
      document.querySelectorAll('.feature-card').forEach(card => {
        observer.observe(card);
      });
    }, 100);
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
  }

  scrollToFeatures(): void {
    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
  }
}
