import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, Video, Clock, CheckCircle, FileCheck, MapPin } from "lucide-react";
import { Link } from "react-router-dom";

const Landing = () => {
  const features = [
    {
      icon: Video,
      title: "Secure Video Verification",
      description: "Real-time video calls with advanced identity verification technology"
    },
    {
      icon: Shield,
      title: "AI-Powered Authentication",
      description: "Facial recognition and liveness detection for maximum security"
    },
    {
      icon: FileCheck,
      title: "Document Validation",
      description: "Instant verification of ID cards, passports, and supporting documents"
    },
    {
      icon: Clock,
      title: "Quick & Convenient",
      description: "Complete verification in minutes from anywhere, anytime"
    },
    {
      icon: CheckCircle,
      title: "Regulatory Compliant",
      description: "Meets KYC and AML requirements for financial institutions"
    },
    {
      icon: MapPin,
      title: "Geo-Verification",
      description: "Location-based authentication for added security layer"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary">
      {/* Navigation */}
      <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold text-foreground">SecureKYC</span>
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" asChild>
              <Link to="/agent-login">Agent Login</Link>
            </Button>
            <Button asChild className="bg-primary hover:bg-primary/90">
              <Link to="/customer-login">Get Started</Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center animate-fade-in">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
            Video KYC Verification Made Simple
          </h1>
          <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
            Complete your identity verification securely from home with our AI-powered 
            video KYC solution. Fast, secure, and compliant.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild className="bg-primary hover:bg-primary/90 text-lg px-8">
              <Link to="/customer-login">Start Verification</Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="text-lg px-8">
              <Link to="/agent-login">Agent Portal</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Why Choose SecureKYC?</h2>
          <p className="text-lg text-muted-foreground">
            Enterprise-grade verification with cutting-edge technology
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Card 
              key={index} 
              className="p-6 shadow-card hover:shadow-elevated transition-all duration-300 border-border hover:border-primary/50 animate-slide-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <feature.icon className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="container mx-auto px-4 py-20 bg-secondary/50 rounded-3xl my-12">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">How It Works</h2>
          <p className="text-lg text-muted-foreground">Complete verification in 4 simple steps</p>
        </div>
        <div className="grid md:grid-cols-4 gap-8 max-w-5xl mx-auto">
          {[
            { step: "1", title: "Register", desc: "Create your account and verify your phone" },
            { step: "2", title: "Upload Documents", desc: "Submit required identification documents" },
            { step: "3", title: "Video Call", desc: "Connect with a verification agent" },
            { step: "4", title: "Get Verified", desc: "Receive approval within minutes" }
          ].map((item, index) => (
            <div key={index} className="text-center">
              <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground text-2xl font-bold flex items-center justify-center mx-auto mb-4">
                {item.step}
              </div>
              <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
              <p className="text-sm text-muted-foreground">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <Card className="p-12 shadow-elevated bg-gradient-to-br from-primary to-primary-glow text-primary-foreground">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Get Verified?</h2>
          <p className="text-lg mb-8 opacity-90">
            Join thousands of users who trust SecureKYC for their identity verification
          </p>
          <Button size="lg" variant="secondary" asChild className="text-lg px-8">
            <Link to="/customer-login">Start Now - It's Free</Link>
          </Button>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t mt-20 py-8">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>&copy; 2024 SecureKYC. All rights reserved. Compliant with global KYC/AML regulations.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
